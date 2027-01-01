/**
 * Change 030, ticket 01 — La demande de code repose le témoin d'appareil
 * (openspec/changes/…030-la-demande-de-code-repose-le-temoin/, issue #511).
 *
 * Couture : requête HTTP réelle via `exports.default.fetch` contre le worker
 * de production, dans workerd, contre la vraie D1 locale. Un témoin expiré est
 * un cookie que le navigateur n'envoie plus : la requête part simplement sans
 * lui, aucune horloge n'est à simuler. Seul double : l'espion posé sur la
 * liaison d'expédition (`send_email`, hors process).
 */
import { env, exports } from 'cloudflare:workers';
import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DUREE_DE_VIE_CODE_SECONDES } from '../../src/core/auth/code.ts';
import { DELAI_PLANCHER_MS, PLAFOND_CODES_PAR_HEURE } from '../../src/core/auth/regles.ts';
import { TEXTE_ANNONCE_PANNE, TEXTE_ANNONCE_SEUIL } from '../../src/admin/textes.ts';
import { placerAuDebutDUneHeure } from './outils-horloge.ts';

const URL_CONNEXION = 'https://example.com/admin/connexion';
const NOM_TEMOIN = 'identifiant-appareil';
const NOM_COOKIE_SESSION = '__Host-session';
const ADRESSE_AUTORISEE = 'editrice@example.com';
const ADRESSE_QUELCONQUE = 'quelquun-dautre@example.com';
const ADRESSES = [ADRESSE_AUTORISEE, ADRESSE_QUELCONQUE];
/** Chaque adresse, d'abord sans témoin, puis avec un témoin que la réponse ne doit pas reposer. */
const ADRESSES_SANS_ET_AVEC_TEMOIN = ADRESSES.flatMap((adresse): [string, string | null][] => [
  [adresse, null],
  [adresse, 'temoin-present'],
]);
const CLE_LIAISON_EXPEDITION = 'EXPEDITEUR_CODE_CONNEXION';
const ORIGINE = '203.0.113.30';
const SEUIL = 20;
const CODE_VALIDE = '10203040';
const TEXTE_PLAFOND = 'Trop de demandes de connexion ont déjà été envoyées récemment.';
const MARQUEUR_ECRAN = 'Recevoir un code';
const DELAI_TEST_MS = 60_000;

interface DBLike {
  prepare(requete: string): {
    bind(...valeurs: unknown[]): { run(): Promise<unknown> };
    run(): Promise<unknown>;
    all(): Promise<{ results: Record<string, unknown>[] }>;
  };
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

let schemaApplique: Promise<void> | null = null;
/** Le schéma posé et l'adresse autorisée enregistrée. */
async function preparerInstance(): Promise<DBLike> {
  const db = obtenirDB();
  schemaApplique ??= (async () => {
    const adresses = await import('../../migrations/0002_adresses_autorisees_et_codes_connexion.sql?raw');
    const sessions = await import('../../migrations/0003_sessions.sql?raw');
    const seuil = await import('../../migrations/0012_seuil_par_origine.sql?raw');
    for (const module of [adresses, sessions, seuil]) {
      for (const requete of separerRequetes(module.default)) {
        await db.prepare(requete).run();
      }
    }
  })();
  await schemaApplique;
  await db.prepare('insert into adresses_autorisees (adresse) values (?1)').bind(ADRESSE_AUTORISEE).run();
  return db;
}

beforeEach(placerAuDebutDUneHeure);

afterEach(async () => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(env, CLE_LIAISON_EXPEDITION);
  const db = obtenirDB();
  for (const table of ['comptes_seuil', 'fenetre_seuil', 'codes_connexion', 'adresses_autorisees', 'sessions']) {
    await db.prepare(`delete from ${table}`).run();
  }
});

async function lignes(db: DBLike, table: string): Promise<Record<string, unknown>[]> {
  return (await db.prepare(`select * from ${table}`).all()).results;
}

/** Pose l'espion d'expédition et rend la liste, tenue à jour, des messages demandés. */
function poserExpediteurEspion(): { text: string }[] {
  const messages: { text: string }[] = [];
  (env as unknown as Record<string, unknown>)[CLE_LIAISON_EXPEDITION] = {
    send(message: { text: string }): Promise<void> {
      messages.push(message);
      return Promise.resolve();
    },
  };
  return messages;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Soumet l'écran de connexion ; `temoin` à `null` : le navigateur n'a plus de témoin à envoyer. */
async function soumettre(champ: 'adresse' | 'code', valeur: string, temoin: string | null): Promise<Response> {
  return exports.default.fetch(
    new Request(URL_CONNEXION, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        origin: 'https://example.com',
        'cf-connecting-ip': ORIGINE,
        ...(temoin === null ? {} : { cookie: `${NOM_TEMOIN}=${temoin}` }),
      },
      body: `${champ}=${encodeURIComponent(valeur)}`,
    }),
  );
}

interface Temoin {
  valeur: string;
  attributs: string[];
}

/** Tous les témoins posés par une réponse : un seul est attendu, ou aucun. */
function temoinsPoses(reponse: Response): Temoin[] {
  return reponse.headers
    .getSetCookie()
    .filter((entete) => entete.startsWith(`${NOM_TEMOIN}=`))
    .map((entete) => {
      const [paire, ...attributs] = entete.split(';').map((s) => s.trim());
      return { valeur: paire.slice(NOM_TEMOIN.length + 1), attributs };
    });
}

function seulTemoinPose(reponse: Response): Temoin {
  const temoins = temoinsPoses(reponse);
  expect(temoins).toHaveLength(1);
  return temoins[0];
}

/** Les attributs exacts du témoin, durée entière comprise : ceux que pose aussi l'affichage de l'écran. */
async function attributsALAffichage(): Promise<string[]> {
  return seulTemoinPose(await exports.default.fetch(new Request(URL_CONNEXION))).attributs;
}

/** Tous les champs d'en-tête, hors `date` et la valeur du témoin (ses attributs restent comparés). */
function entetesHorsValeurDuTemoin(reponse: Response): [string, string][] {
  const { valeur } = seulTemoinPose(reponse);
  return Array.from(reponse.headers.entries())
    .filter(([cle]) => cle !== 'date')
    .map(([cle, contenu]): [string, string] => [cle, contenu.replace(valeur, '<témoin>')])
    .sort(([a], [b]) => a.localeCompare(b));
}

async function semerCode(db: DBLike, codeClair: string, temoin: string): Promise<void> {
  const sel = 'sel-de-semis-030';
  const condense = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sel}:${codeClair}`));
  const empreinte = Array.from(new Uint8Array(condense), (o) => o.toString(16).padStart(2, '0')).join('');
  const maintenant = Date.now();
  await db
    .prepare(
      'insert into codes_connexion (identifiant_appareil, empreinte, sel, creee_le, expire_le) values (?1, ?2, ?3, ?4, ?5)',
    )
    .bind(temoin, empreinte, sel, maintenant, maintenant + DUREE_DE_VIE_CODE_SECONDES * 1000)
    .run();
}

it.each([
  { cas: 'sans témoin', temoin: null },
  { cas: 'avec un témoin vide', temoin: '' },
])(
  'SC-01a — l’adresse autorisée soumise $cas : un témoin neuf est posé, un code lié à lui est écrit, son expédition est demandée',
  async ({ temoin }) => {
    const db = await preparerInstance();
    const messages = poserExpediteurEspion();

    const reponse = await soumettre('adresse', ADRESSE_AUTORISEE, temoin);

    expect(await reponse.text()).toContain(MARQUEUR_ECRAN);
    const pose = seulTemoinPose(reponse);
    expect(pose.valeur).toMatch(/^[0-9a-f-]{36}$/);
    expect(pose.attributs).toContain(`Max-Age=${String(DUREE_DE_VIE_CODE_SECONDES)}`);
    expect(pose.attributs).toEqual(await attributsALAffichage());
    const codes = await lignes(db, 'codes_connexion');
    expect(codes.map((code) => code.identifiant_appareil)).toEqual([pose.valeur]);
    await vi.waitFor(() => {
      expect(messages).toHaveLength(1);
    });
  },
);

it('SC-01b — le code reçu après une demande sans témoin ouvre la session avec le témoin posé par la réponse', async () => {
  const db = await preparerInstance();
  const messages = poserExpediteurEspion();
  const demande = await soumettre('adresse', ADRESSE_AUTORISEE, null);
  await vi.waitFor(() => {
    expect(messages).toHaveLength(1);
  });
  const code = messages[0].text.replace('Code : ', '');

  const reponse = await soumettre('code', code, seulTemoinPose(demande).valeur);

  expect(reponse.status).toBe(302);
  expect(reponse.headers.get('location')).toBe('/admin/');
  expect(reponse.headers.getSetCookie().some((entete) => entete.startsWith(`${NOM_COOKIE_SESSION}=`))).toBe(true);
  expect(await lignes(db, 'sessions')).toHaveLength(1);
});

it('SC-01c — sans témoin, adresse autorisée et adresse quelconque : même corps, mêmes en-têtes hors la valeur du témoin, même plancher ; rien n’est écrit ni expédié pour la seconde', async () => {
  const db = await preparerInstance();
  const messages = poserExpediteurEspion();

  const debutQuelconque = Date.now();
  const quelconque = await soumettre('adresse', ADRESSE_QUELCONQUE, null);
  const dureeQuelconque = Date.now() - debutQuelconque;
  await pause(150);
  expect(await lignes(db, 'codes_connexion')).toHaveLength(0);
  expect(messages).toHaveLength(0);

  const debutAutorisee = Date.now();
  const autorisee = await soumettre('adresse', ADRESSE_AUTORISEE, null);
  const dureeAutorisee = Date.now() - debutAutorisee;

  expect([quelconque.status, autorisee.status]).toEqual([200, 200]);
  const corps = await autorisee.text();
  expect(corps).toContain(MARQUEUR_ECRAN);
  expect(await quelconque.text()).toBe(corps);
  expect(entetesHorsValeurDuTemoin(quelconque)).toEqual(entetesHorsValeurDuTemoin(autorisee));
  expect(seulTemoinPose(quelconque).valeur).not.toBe(seulTemoinPose(autorisee).valeur);
  expect(Math.min(dureeQuelconque, dureeAutorisee)).toBeGreaterThanOrEqual(DELAI_PLANCHER_MS);
  // L'expédition part après la réponse : l'attendre ici, sinon elle tombe dans l'espion du test suivant.
  await vi.waitFor(() => {
    expect(messages).toHaveLength(1);
  });
});

it.each(['adresses_autorisees', 'codes_connexion'])(
  'SC-01c — table %s illisible, sans témoin : un témoin est posé quand même, identiquement pour les deux adresses',
  async (table) => {
    const db = await preparerInstance();
    const messages = poserExpediteurEspion();
    await db.prepare(`alter table ${table} rename to ${table}_illisible`).run();

    try {
      const autorisee = await soumettre('adresse', ADRESSE_AUTORISEE, null);
      const quelconque = await soumettre('adresse', ADRESSE_QUELCONQUE, null);

      expect([autorisee.status, quelconque.status]).toEqual([200, 200]);
      const corps = await autorisee.text();
      expect(corps).toContain(MARQUEUR_ECRAN);
      expect(await quelconque.text()).toBe(corps);
      // `entetesHorsValeurDuTemoin` exige qu'un témoin, et un seul, soit posé.
      expect(entetesHorsValeurDuTemoin(quelconque)).toEqual(entetesHorsValeurDuTemoin(autorisee));
      expect(messages).toHaveLength(0);
    } finally {
      await db.prepare(`alter table ${table}_illisible rename to ${table}`).run();
    }
  },
);

it.each(ADRESSES)('SC-01d — un témoin présent est reposé à l’identique, pour une durée entière (%s)', async (adresse) => {
  await preparerInstance();
  poserExpediteurEspion();
  const temoin = crypto.randomUUID();

  const reponse = await soumettre('adresse', adresse, temoin);

  expect(seulTemoinPose(reponse)).toEqual({ valeur: temoin, attributs: await attributsALAffichage() });
});

it('SC-01e — plafond atteint, sans témoin : l’annonce et le témoin paraissent, identiquement pour les deux adresses', async () => {
  const db = await preparerInstance();
  const messages = poserExpediteurEspion();
  for (let i = 0; i < PLAFOND_CODES_PAR_HEURE; i += 1) {
    await semerCode(db, `C0DE000${String(i)}`, 'un-autre-appareil');
  }

  const autorisee = await soumettre('adresse', ADRESSE_AUTORISEE, null);
  const quelconque = await soumettre('adresse', ADRESSE_QUELCONQUE, null);

  const corps = await autorisee.text();
  expect(corps).toContain(TEXTE_PLAFOND);
  expect(await quelconque.text()).toBe(corps);
  expect(entetesHorsValeurDuTemoin(quelconque)).toEqual(entetesHorsValeurDuTemoin(autorisee));
  expect(await lignes(db, 'codes_connexion')).toHaveLength(PLAFOND_CODES_PAR_HEURE);
  expect(messages).toHaveLength(0);
});

it(
  'SC-01f — au-delà du seuil de l’origine, une adresse soumise sans ou avec témoin n’en reçoit aucun et aucun code n’est écrit',
  async () => {
    const db = await preparerInstance();
    poserExpediteurEspion();
    for (let i = 0; i < SEUIL; i += 1) {
      await (await soumettre('code', `faux-${String(i)}`, null)).text();
    }

    for (const [adresse, temoin] of ADRESSES_SANS_ET_AVEC_TEMOIN) {
      const reponse = await soumettre('adresse', adresse, temoin);
      expect(await reponse.text()).toContain(TEXTE_ANNONCE_SEUIL);
      expect(temoinsPoses(reponse)).toEqual([]);
    }
    expect(await lignes(db, 'codes_connexion')).toHaveLength(0);
  },
  DELAI_TEST_MS,
);

it('SC-01f — pendant une panne du comptage, une adresse soumise sans ou avec témoin n’en reçoit aucun et aucun code n’est écrit', async () => {
  const db = await preparerInstance();
  poserExpediteurEspion();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await db
    .prepare(
      "create trigger panne_seuil_030 before insert on comptes_seuil begin select raise(abort, 'panne'); end",
    )
    .run();

  try {
    for (const [adresse, temoin] of ADRESSES_SANS_ET_AVEC_TEMOIN) {
      const reponse = await soumettre('adresse', adresse, temoin);
      expect((await reponse.text()).replaceAll('&#39;', "'")).toContain(TEXTE_ANNONCE_PANNE);
      expect(temoinsPoses(reponse)).toEqual([]);
    }
    expect(await lignes(db, 'codes_connexion')).toHaveLength(0);
  } finally {
    await db.prepare('drop trigger if exists panne_seuil_030').run();
  }
});

it('SC-01g — un code valide soumis sans témoin n’ouvre aucune session, n’est pas consommé, et aucun témoin n’est posé', async () => {
  const db = await preparerInstance();
  await semerCode(db, CODE_VALIDE, 'appareil-demandeur');

  const reponse = await soumettre('code', CODE_VALIDE, null);

  expect(reponse.status).toBe(200);
  expect(reponse.headers.getSetCookie()).toEqual([]);
  const [code] = await lignes(db, 'codes_connexion');
  expect(code.utilise_le).toBeNull();
  expect(code.essais).toBe(0);
  expect(await lignes(db, 'sessions')).toHaveLength(0);
});

it('SC-01g — un code soumis avec un témoin, refusé puis accepté, ne fait reposer aucun témoin', async () => {
  const db = await preparerInstance();
  const temoin = 'appareil-demandeur';
  await semerCode(db, CODE_VALIDE, temoin);

  const refusee = await soumettre('code', 'faux', temoin);
  const acceptee = await soumettre('code', CODE_VALIDE, temoin);

  expect([refusee.status, acceptee.status]).toEqual([200, 302]);
  expect(temoinsPoses(refusee)).toEqual([]);
  expect(temoinsPoses(acceptee)).toEqual([]);
});
