/**
 * Ticket 05 du change 025 — Le réétablissement rend l'administration à l'éditrice qui a perdu sa boîte
 * et son code de secours (openspec/changes/025-dossier-d-instance/tickets/05-*.md), ADR-0032, ADR-0033.
 *
 * Couture : le bloc de commandes est extrait du vrai fichier `reetablissement.md`, joué sur la D1 locale
 * (ADR-0014) portant toutes les migrations, puis les vraies routes sont exercées par
 * `exports.default.fetch` dans `workerd`. Seule la liaison d'expédition est remplacée.
 */
import { env, exports } from 'cloudflare:workers';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';

const PROCEDURE = import.meta.glob<string>('/docs/dossier-d-instance/reetablissement.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const MIGRATIONS = import.meta.glob<string>('/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const NOM_COOKIE_SESSION = '__Host-session';
const NOM_COOKIE_APPAREIL = 'identifiant-appareil';
const CLE_LIAISON = 'EXPEDITEUR_CODE_CONNEXION';
const ORIGINE = 'https://example.com';
const ANCIENNE = 'editrice@exemple.fr';
const NOUVELLE = 'nouvelle@exemple.fr';
const EMPLACEMENT_ADRESSE = '<nouvelle adresse>';
// Vingt-six signes de l'alphabet du code de secours.
const CODE_DE_SECOURS = '0123456789ABCDEFGHJKMNPQRV';

/** Les tables d'authentification que le bloc vide, `adresses_autorisees` comprise (puis réinscrite). */
const TABLES_VIDEES_PAR_LE_BLOC = [
  'adresses_autorisees',
  'code_de_secours',
  'codes_connexion',
  'codes_remplacement',
  'remplacement_adresse',
  'sessions',
];
/** Liées à l'authentification mais sans adresse, code ni session : des compteurs, que le bloc laisse. */
const TABLES_DE_COMPTAGE_CONSERVEES = ['comptes_seuil', 'fenetre_seuil', 'messages_remplacement'];
/** Le contenu du site et les demandes : sans effet sur qui peut entrer. */
const TABLES_HORS_AUTHENTIFICATION = [
  'brouillons_emplacements',
  'brouillons_formulaires',
  'brouillons_reglages',
  'demandes',
  'medias',
  'medias_effacees',
  'numeros_options',
  'publication',
  'publies_emplacements',
  'publies_formulaires',
  'publies_reglages',
];

interface InstructionLike {
  bind(...valeurs: unknown[]): InstructionLike;
  run(): Promise<unknown>;
  all(): Promise<{ results: Record<string, unknown>[] }>;
}
interface DBLike {
  prepare(requete: string): InstructionLike;
}

function obtenirDB(): DBLike {
  return (env as unknown as { DB: DBLike }).DB;
}

function separerRequetes(sql: string): string[] {
  return sql
    .split('\n')
    .map((ligne) => ligne.replace(/--.*/, ''))
    .join('\n')
    .split(';')
    .map((requete) => requete.trim())
    .filter(Boolean);
}

let schemaPret: Promise<void> | null = null;
async function assurerSchema(): Promise<DBLike> {
  const db = obtenirDB();
  schemaPret ??= (async () => {
    for (const [, sql] of Object.entries(MIGRATIONS).sort(([a], [b]) => a.localeCompare(b))) {
      for (const requete of separerRequetes(sql)) {
        await db.prepare(requete).run();
      }
    }
    // Ajoutée par le garde de session, pas par une migration.
    await db.prepare('alter table sessions add column dernier_usage_le integer').run();
  })();
  await schemaPret;
  return db;
}

/** Le bloc `sql` de la procédure qui ferme les sessions, tel qu'il est écrit. */
function blocDeCommandes(): string {
  const texte = Object.values(PROCEDURE).join('');
  expect(texte, 'docs/dossier-d-instance/reetablissement.md absent : la procédure reste à écrire').not.toBe('');
  const blocs = Array.from(texte.matchAll(/^[ \t]*```sql[ \t]*\n([\s\S]*?)^[ \t]*```/gm), (m) => m[1]);
  const bloc = blocs.find((b) => /delete from sessions/i.test(b));
  expect(bloc, 'bloc de commandes `sql` introuvable dans la procédure').toBeDefined();
  return bloc ?? '';
}

/** Joue le bloc, une commande après l'autre, l'adresse seule changée. */
async function jouerLeBloc(db: DBLike, adresse: string): Promise<void> {
  const bloc = blocDeCommandes();
  expect(bloc.split(EMPLACEMENT_ADRESSE), `le bloc porte un seul emplacement ${EMPLACEMENT_ADRESSE}`).toHaveLength(2);
  for (const requete of separerRequetes(bloc.replace(EMPLACEMENT_ADRESSE, () => adresse))) {
    await db.prepare(requete).run();
  }
}

beforeEach(async () => {
  await assurerSchema();
  (env as unknown as Record<string, unknown>)[CLE_LIAISON] = {
    async send(): Promise<void> {
      // l'envoi se juge par ce que la base inscrit : le message n'est pas observé.
      await Promise.resolve();
    },
  };
});

afterEach(async () => {
  const db = obtenirDB();
  for (const table of [...TABLES_VIDEES_PAR_LE_BLOC, ...TABLES_DE_COMPTAGE_CONSERVEES]) {
    await db.prepare(`delete from ${table}`).run();
  }
  Reflect.deleteProperty(env, CLE_LIAISON);
});

async function compter(db: DBLike, table: string): Promise<number> {
  const { results } = await db.prepare(`select count(*) as n from ${table}`).all();
  return Number(results[0].n);
}

async function adressesAutorisees(db: DBLike): Promise<unknown[]> {
  const { results } = await db.prepare('select adresse from adresses_autorisees').all();
  return results.map((ligne) => ligne.adresse);
}

async function autoriser(db: DBLike, adresse: string): Promise<void> {
  await db.prepare('insert into adresses_autorisees (adresse) values (?1)').bind(adresse).run();
}

async function semerSession(db: DBLike): Promise<string> {
  const id = `session-reetablissement-${crypto.randomUUID()}`;
  const maintenant = Date.now();
  await db
    .prepare('insert into sessions (id, identifiant_appareil, creee_le, dernier_usage_le) values (?1, ?2, ?3, ?4)')
    .bind(id, 'appareil-de-test', maintenant, maintenant)
    .run();
  return id;
}

async function sha256Hex(texte: string): Promise<string> {
  const condense = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(condense), (o) => o.toString(16).padStart(2, '0')).join('');
}

async function mettreUnCodeDeSecours(db: DBLike): Promise<void> {
  await db
    .prepare('insert into code_de_secours (id, empreinte, cree_le) values (1, ?1, ?2)')
    .bind(await sha256Hex(CODE_DE_SECOURS), Date.now())
    .run();
}

async function ouvrirUnRemplacement(db: DBLike, session: string): Promise<void> {
  const maintenant = Date.now();
  await db
    .prepare('insert into remplacement_adresse (id, adresse, session, ouvert_le) values (1, ?1, ?2, ?3)')
    .bind('autre@exemple.fr', session, maintenant)
    .run();
  await db
    .prepare('insert into codes_remplacement (empreinte, sel, session, creee_le, expire_le) values (?1, ?2, ?3, ?4, ?5)')
    .bind(await sha256Hex('sel:01VMNPQR'), 'sel', session, maintenant, maintenant + 15 * 60 * 1000)
    .run();
  await db.prepare('insert into messages_remplacement (envoye_le) values (?1)').bind(maintenant).run();
}

function lire(route: string, session: string): Promise<Response> {
  return exports.default.fetch(
    new Request(`${ORIGINE}${route}`, { redirect: 'manual', headers: { cookie: `${NOM_COOKIE_SESSION}=${session}` } }),
  );
}

function poster(route: string, corps: string, cookie: string): Promise<Response> {
  return exports.default.fetch(
    new Request(`${ORIGINE}${route}`, {
      method: 'POST',
      redirect: 'manual',
      headers: { origin: ORIGINE, 'content-type': 'application/x-www-form-urlencoded', cookie },
      body: corps,
    }),
  );
}

/** Demande un code de connexion par la vraie route et rend le nombre de codes que la base a inscrits. */
async function codesInscritsPour(db: DBLike, adresse: string): Promise<number> {
  const avant = await compter(db, 'codes_connexion');
  const reponse = await poster(
    '/admin/connexion',
    `adresse=${encodeURIComponent(adresse)}`,
    `${NOM_COOKIE_APPAREIL}=appareil-de-test`,
  );
  expect(reponse.status).toBe(200);
  return (await compter(db, 'codes_connexion')) - avant;
}

function attendreLeRenvoiVersLaConnexion(reponse: Response): void {
  expect([301, 302, 303, 307, 308]).toContain(reponse.status);
  expect(reponse.headers.get('location')).toContain('/admin/connexion');
}

describe('le bloc joué sur une base dont une autre adresse était autorisée', () => {
  it('SC-05c — la nouvelle adresse est la seule autorisée et la demande de code pour elle inscrit un code', async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);

    await jouerLeBloc(db, NOUVELLE);

    expect(await adressesAutorisees(db)).toEqual([NOUVELLE]);
    expect(await codesInscritsPour(db, NOUVELLE)).toBe(1);
  });

  it("SC-05c — la base ne porte ni code de secours, ni session, ni remplacement : le bloc aboutit quand même", async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);

    await jouerLeBloc(db, NOUVELLE);

    expect(await adressesAutorisees(db)).toEqual([NOUVELLE]);
  });

  it('SC-05c — une adresse posée avec une majuscule est reconnue saisie en minuscules, et la procédure la demande en minuscules, sans espace', async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);

    await jouerLeBloc(db, 'Nouvelle@Exemple.fr');

    expect(await codesInscritsPour(db, NOUVELLE)).toBe(1);
    const texte = Object.values(PROCEDURE).join('');
    expect(texte).toMatch(/minuscules/i);
    expect(texte).toMatch(/sans\s+espace/i);
  });

  it("SC-05d — l'ancienne adresse n'est plus autorisée : aucun code n'est inscrit pour elle", async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);

    await jouerLeBloc(db, NOUVELLE);

    expect(await adressesAutorisees(db)).not.toContain(ANCIENNE);
    expect(await codesInscritsPour(db, ANCIENNE)).toBe(0);
  });

  it('SC-05d — une session ouverte avant est renvoyée vers la connexion', async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);
    const session = await semerSession(db);
    expect((await lire('/admin/mes-pages', session)).status).toBe(200);

    await jouerLeBloc(db, NOUVELLE);

    attendreLeRenvoiVersLaConnexion(await lire('/admin/mes-pages', session));
  });

  it("SC-05d — vers la même adresse que celle en place : elle reste autorisée, sessions et code de secours sont retirés", async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);
    await mettreUnCodeDeSecours(db);
    const session = await semerSession(db);

    await jouerLeBloc(db, ANCIENNE);

    expect(await adressesAutorisees(db)).toEqual([ANCIENNE]);
    expect(await compter(db, 'code_de_secours')).toBe(0);
    attendreLeRenvoiVersLaConnexion(await lire('/admin/mes-pages', session));
  });

  it("SC-05d — toute table de la base est classée, et le bloc vide toutes les tables d'authentification connues", async () => {
    const db = obtenirDB();
    const { results } = await db
      .prepare(
        "select name from sqlite_master where type = 'table' and name not like 'sqlite!_%' escape '!' and name not like '!_cf!_%' escape '!' and name not like 'd1!_%' escape '!'",
      )
      .all();
    const enBase = results.map((ligne) => String(ligne.name)).sort((a, b) => a.localeCompare(b));

    expect(enBase, 'table non classée : la ranger à la main, et l’ajouter au bloc si elle ouvre l’administration').toEqual(
      [...TABLES_VIDEES_PAR_LE_BLOC, ...TABLES_DE_COMPTAGE_CONSERVEES, ...TABLES_HORS_AUTHENTIFICATION].sort((a, b) => a.localeCompare(b)),
    );
    const videes = Array.from(blocDeCommandes().matchAll(/delete\s+from\s+(\w+)/gi), (m) => m[1]).sort((a, b) => a.localeCompare(b));
    expect(videes).toEqual(TABLES_VIDEES_PAR_LE_BLOC);
  });
});

describe('le bloc joué sur une base qui portait un code de secours', () => {
  it("SC-05e — l'ancien code de secours est refusé par la route de reprise", async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);
    await mettreUnCodeDeSecours(db);

    await jouerLeBloc(db, NOUVELLE);
    const reponse = await poster('/admin/reprise', `code=${CODE_DE_SECOURS}`, `${NOM_COOKIE_APPAREIL}=appareil-de-test`);

    expect(reponse.status).toBe(200);
    expect(reponse.headers.getSetCookie().some((e) => e.startsWith(`${NOM_COOKIE_SESSION}=`))).toBe(false);
    expect(await compter(db, 'sessions')).toBe(0);
  });

  it("SC-05e — l'écran « Code de secours » propose d'en créer un", async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);
    await mettreUnCodeDeSecours(db);

    await jouerLeBloc(db, NOUVELLE);
    const reponse = await lire('/admin/code-de-secours', await semerSession(db));

    expect(reponse.status).toBe(200);
    expect(await reponse.text()).toContain('Créer le code de secours');
  });
});

describe("le bloc joué sur une base où un remplacement d'adresse était en cours", () => {
  it('SC-05g — le remplacement est abandonné et il ne reste aucun de ses codes', async () => {
    const db = obtenirDB();
    await autoriser(db, ANCIENNE);
    await ouvrirUnRemplacement(db, await semerSession(db));

    await jouerLeBloc(db, NOUVELLE);

    expect(await compter(db, 'remplacement_adresse')).toBe(0);
    expect(await compter(db, 'codes_remplacement')).toBe(0);
    expect(await adressesAutorisees(db)).toEqual([NOUVELLE]);
  });
});
