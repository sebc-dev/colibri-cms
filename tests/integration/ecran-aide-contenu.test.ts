/**
 * Ticket 04 du change 025 — L'écran « Aide » dit comment retrouver son administration, sans rien
 * porter de l'instance (openspec/changes/025-dossier-d-instance/tickets/04-*.md).
 *
 * Couture : requête HTTP réelle via `exports.default.fetch` contre le worker compilé, dans
 * `workerd`, session et adresse autorisée semées en D1 (même patron que `ecran-aide.test.ts`).
 *
 * Les phrases ne sont pas fixées par le ticket : les assertions portent sur leur sens. Les titres
 * des parties, leur ordre et la désignation « la personne qui s'occupe de votre site » le sont.
 *
 * SC-04h (tenue à 360 px) ne se voit pas côté serveur : docs/cahier-de-test.md, § 55.
 */
import { env, exports } from 'cloudflare:workers';
import { describe, it, expect, afterEach } from 'vitest';

const TITRE_PUBLIER = 'Mettre votre site à jour';
const TITRE_ECHEC = "Si une publication n'aboutit pas";
const TITRE_CODES = 'Si vous ne recevez plus vos codes';
const TITRE_DOSSIER = 'Le dossier de votre site';
const TITRES = [TITRE_PUBLIER, TITRE_ECHEC, TITRE_CODES, TITRE_DOSSIER];

/** Cherchés en mots entiers, au singulier comme au pluriel. */
const TERMES_DE_DEVELOPPEUR = [
  'déploiement',
  'déployer',
  'redéploiement',
  'dépôt',
  'build',
  'base',
  'clé',
  'commit',
  'branche',
  'serveur',
  'jeton',
  'token',
  'api',
  'cookie',
  'github',
  'cloudflare',
  'intégrateur',
];

/** Les marques d'une commande ou d'une procédure destinée à un tiers. */
const MARQUES_DE_PROCEDURE = [
  /(?<!\p{L})(?:npm|npx|git|node|wrangler|sql)(?!\p{L})/iu,
  /(?<!\S)--?[a-z]+/i,
  /redéplo/i,
  /reconstrui|reconstruction|rebâti/i,
  /réétabli/i,
];

interface InstructionLike {
  bind(...valeurs: unknown[]): { run(): Promise<unknown> };
  run(): Promise<unknown>;
  all(): Promise<{ results: unknown[] }>;
}

interface DBLike {
  prepare(query: string): InstructionLike;
}

function obtenirDB(): DBLike {
  return (env as unknown as { DB: DBLike }).DB;
}

async function jouerMigration(db: DBLike, sql: string): Promise<void> {
  const requetes = sql
    .split('\n')
    .map((ligne) => ligne.replace(/--.*/, ''))
    .join('\n')
    .split(';')
    .map((requete) => requete.trim())
    .filter(Boolean);
  for (const requete of requetes) {
    await db.prepare(requete).run();
  }
}

let schemaPret: Promise<void> | null = null;
async function assurerSchema(): Promise<DBLike> {
  const db = obtenirDB();
  schemaPret ??= (async () => {
    const adresses = await import('../../migrations/0002_adresses_autorisees_et_codes_connexion.sql?raw');
    const sessions = await import('../../migrations/0003_sessions.sql?raw');
    await jouerMigration(db, adresses.default);
    await jouerMigration(db, sessions.default);
    try {
      await db.prepare('alter table sessions add column dernier_usage_le integer').run();
    } catch {
      // déjà ajoutée (rejeu au sein du même run de fichier) : sans effet.
    }
  })();
  await schemaPret;
  return db;
}

afterEach(async () => {
  const db = await assurerSchema();
  await db.prepare('delete from sessions').run();
  await db.prepare('delete from adresses_autorisees').run();
});

/** Fait de la base celle d'une instance dont l'adresse autorisée est `adresse`. */
async function semerInstance(adresse: string): Promise<void> {
  const db = await assurerSchema();
  await db.prepare('delete from adresses_autorisees').run();
  await db.prepare('insert into adresses_autorisees (adresse) values (?1)').bind(adresse).run();
  const { results } = await db.prepare('select adresse from adresses_autorisees').all();
  expect(results).toEqual([{ adresse }]);
}

interface Ecran {
  corps: string;
  entetes: string;
  main: string;
}

/** L'écran « Aide » demandé avec une session ouverte. */
async function ouvrirAide(): Promise<Ecran> {
  const db = await assurerSchema();
  const id = `session-aide-contenu-${crypto.randomUUID()}`;
  const maintenant = Date.now();
  await db
    .prepare('insert into sessions (id, identifiant_appareil, creee_le, dernier_usage_le) values (?1, ?2, ?3, ?4)')
    .bind(id, 'appareil-de-test', maintenant, maintenant)
    .run();
  const reponse = await exports.default.fetch(
    new Request('https://example.com/admin/aide', {
      redirect: 'manual',
      headers: { cookie: `__Host-session=${id}` },
    }),
  );
  expect(reponse.status, '/admin/aide devrait répondre 200').toBe(200);
  const corps = await reponse.text();
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(corps)?.[1];
  if (main === undefined) throw new Error('/admin/aide : contenu (<main>) absent');
  return { corps, entetes: JSON.stringify([...reponse.headers]), main };
}

/** Le texte visible : sans balise, apostrophes et espaces unifiées. */
function normaliser(html: string): string {
  return html
    .replace(/<[^<>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/&#39;|&#x27;|&apos;|&rsquo;|’/gi, "'")
    .replace(/&amp;/g, '&')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tout ce que l'éditrice peut lire ou entendre : le texte, et les attributs qui en portent. */
function texteDeLAide(main: string): string {
  const attributs = [...main.matchAll(/\s(?:aria-label|title|alt)="([^"]*)"/g)].map((m) => m[1]);
  return normaliser([main, ...attributs].join(' '));
}

/** Les parties de l'écran, une par titre de niveau 2, dans l'ordre de lecture. */
function parties(main: string): { titre: string; html: string; texte: string }[] {
  return main
    .split(/(?=<h2[\s>])/)
    .slice(1)
    .map((html) => {
      const [, titre = '', suite = ''] = /^<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*)$/.exec(html) ?? [];
      return { titre: normaliser(titre), html: suite, texte: normaliser(suite) };
    });
}

/** La partie attendue à ce rang : son titre et sa place après « Mettre votre site à jour ». */
function partie(main: string, titre: string): { html: string; texte: string } {
  const trouvee = parties(main).at(TITRES.indexOf(titre));
  if (trouvee?.titre !== titre) throw new Error(`partie « ${titre} » absente ou hors de sa place`);
  return trouvee;
}

/**
 * L'écran entier, ses quatre parties présentes : une absence (d'adresse, de terme) constatée sur un
 * écran incomplet ne prouverait rien.
 */
async function ouvrirAideComplete(): Promise<Ecran> {
  const ecran = await ouvrirAide();
  expect(parties(ecran.main).map((p) => p.titre)).toEqual(TITRES);
  return ecran;
}

describe("l'écran « Aide », ses trois autres parties", () => {
  it("SC-04a — l'écran « Aide » dit d'entrer par le code de secours, puis de remplacer son adresse depuis l'écran « Adresse e-mail »", async () => {
    const { main } = await ouvrirAide();

    const { html, texte } = partie(main, TITRE_CODES);

    expect(texte).toMatch(/code de secours[\s\S]*puis[\s\S]*remplace[\s\S]*adresse/i);
    expect(texte).toMatch(/écran «\s?Adresse e-mail\s?»/);
    const liens = [...html.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
      href: /href="([^"]*)"/.exec(m[1])?.[1],
      texte: normaliser(m[2]),
      haut: /class="[^"]*\bmin-h-11\b[^"]*"/.test(m[1]),
    }));
    expect(liens).toEqual([
      { href: '/admin/code-de-secours', texte: 'Code de secours', haut: true },
      { href: '/admin/adresse-e-mail', texte: 'Adresse e-mail', haut: true },
    ]);
  });

  it("SC-04b — l'écran « Aide » dit que les corrections restent en place quand une publication n'aboutit pas, et de prévenir la personne qui s'occupe du site", async () => {
    const { main } = await ouvrirAide();

    const { texte } = partie(main, TITRE_ECHEC);

    expect(texte).toMatch(/vos corrections restent (?:bien )?en place/i);
    expect(texte).toMatch(/prévenez la personne qui s'occupe de votre site/i);
  });

  it("SC-04c — l'écran « Aide » dit qu'un dossier a été remis avec le site, à remettre à la personne qui s'occupe du site", async () => {
    const { main } = await ouvrirAide();

    const { texte } = partie(main, TITRE_DOSSIER);

    expect(texte).toMatch(/dossier vous a été remis avec votre site/i);
    expect(texte).toMatch(/remettez[^.]*à la personne qui s'occupe de votre site/i);
    expect(texte).toMatch(/aucun code/i);
  });

  it("SC-04d — demandé sur deux instances de la même version, à l'adresse autorisée différente, l'écran « Aide » porte le même texte", async () => {
    await semerInstance('patissiere.alpha@premiere-instance.test');
    const premiere = await ouvrirAideComplete();
    await semerInstance('fleuriste.beta@seconde-instance.test');
    const seconde = await ouvrirAideComplete();

    expect(seconde.main).toBe(premiere.main);
  });

  it("SC-04e — avec une session ouverte, la réponse de l'écran « Aide » ne porte pas l'adresse autorisée de l'instance", async () => {
    await semerInstance('patissiere.alpha@premiere-instance.test');

    const { corps, entetes } = await ouvrirAideComplete();

    const reponse = `${entetes}\n${corps}`.toLowerCase();
    expect(reponse).not.toContain('patissiere.alpha');
    expect(reponse).not.toContain('premiere-instance');
  });

  it("SC-04f — le texte de l'écran « Aide » ne porte aucun terme de développeur", async () => {
    const texte = texteDeLAide((await ouvrirAideComplete()).main);

    const trouves = TERMES_DE_DEVELOPPEUR.filter((terme) =>
      new RegExp(`(?<!\\p{L})${terme}s?(?!\\p{L})`, 'iu').test(texte),
    );

    expect(trouves).toEqual([]);
  });

  it("SC-04g — le texte de l'écran « Aide » ne porte aucune commande, ni redéploiement, reconstruction ou réétablissement", async () => {
    const { main } = await ouvrirAideComplete();
    const texte = texteDeLAide(main);

    const trouvees = MARQUES_DE_PROCEDURE.filter((marque) => marque.test(texte));

    expect(trouvees).toEqual([]);
    expect(main).not.toMatch(/<(?:code|pre|kbd|samp)[\s>]/);
    // La seule suite d'étapes numérotées est celle de la publication.
    expect(main.match(/<ol[\s>]/g)).toHaveLength(1);
  });
});
