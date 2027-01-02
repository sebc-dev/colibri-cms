/**
 * Ticket 01 du change 032 — L'éditrice peut se déconnecter
 * (openspec/changes/032-l-editrice-peut-se-deconnecter/tickets/01-l-editrice-peut-se-deconnecter.md).
 *
 * Couture : requête HTTP réelle via `exports.default.fetch` contre le worker compilé, dans
 * `workerd`, sessions semées et relues dans la vraie D1 locale (même patron que
 * `fin-de-session.test.ts`). Un envoi porte l'`Origin` du site, comme celui d'un navigateur.
 *
 * SC-01j (le dossier d'instance) vit dans `tests/unit/dossier-d-instance-publication.test.ts`,
 * SC-01l dans `ecrans-gardes-sans-cache.test.ts`, SC-01m dans `session-apres-panne.test.ts` ;
 * SC-01k (place et taille du geste à l'écran) se constate au navigateur : docs/cahier-de-test.md.
 */
import { env, exports } from 'cloudflare:workers';
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { enteteCookieSession } from '../../src/platform/session/index.ts';

const ORIGINE = 'https://example.com';
const ROUTE = '/admin/deconnexion';
const LIBELLE = 'Se déconnecter';
const UN_JOUR_MS = 24 * 60 * 60 * 1000;

interface InstructionLike {
  bind(...valeurs: unknown[]): InstructionLike;
  run(): Promise<unknown>;
  all(): Promise<{ results: unknown[] }>;
}

function obtenirDB(): { prepare(query: string): InstructionLike } {
  return (env as unknown as { DB: { prepare(query: string): InstructionLike } }).DB;
}

beforeAll(async () => {
  const db = obtenirDB();
  const { default: sql } = await import('../../migrations/0003_sessions.sql?raw');
  const requetes = sql
    .split('\n')
    .map((ligne) => ligne.replace(/--.*/, ''))
    .join('\n')
    .split(';')
    .map((requete) => requete.trim())
    .filter(Boolean);
  for (const requete of requetes) await db.prepare(requete).run();
  try {
    await db.prepare('alter table sessions add column dernier_usage_le integer').run();
  } catch {
    // déjà ajoutée : sans effet.
  }
});

afterEach(async () => {
  await obtenirDB().prepare('delete from sessions').run();
});

/** Sème une session dont le dernier usage remonte à `age` ; rend son jeton. */
async function semerSession(age = 0): Promise<string> {
  const id = `session-deconnexion-${crypto.randomUUID()}`;
  const date = Date.now() - age;
  await obtenirDB()
    .prepare('insert into sessions (id, identifiant_appareil, creee_le, dernier_usage_le) values (?1, ?2, ?3, ?4)')
    .bind(id, 'appareil-de-test', date, date)
    .run();
  return id;
}

async function sessionsEnBase(): Promise<string[]> {
  const { results } = await obtenirDB().prepare('select id from sessions').all();
  return (results as { id: string }[]).map((ligne) => ligne.id);
}

function demander(
  chemin: string,
  options: { jeton?: string; methode?: string; origine?: string } = {},
): Promise<Response> {
  const { jeton, methode = 'GET', origine = ORIGINE } = options;
  const entetes = new Headers();
  if (jeton !== undefined) entetes.set('cookie', `__Host-session=${jeton}`);
  if (methode === 'POST') {
    entetes.set('origin', origine);
    entetes.set('content-type', 'application/x-www-form-urlencoded');
  }
  return exports.default.fetch(
    new Request(`${ORIGINE}${chemin}`, { method: methode, headers: entetes, redirect: 'manual' }),
  );
}

const seDeconnecter = (jeton?: string): Promise<Response> => demander(ROUTE, { jeton, methode: 'POST' });

/** La réponse renvoie vers l'écran de connexion, à ouvrir par GET (303). */
function attendreLeRenvoiVersLaConnexion(reponse: Response): void {
  expect(reponse.status).toBe(303);
  expect(reponse.headers.get('location')).toBe('/admin/connexion');
}

/** La valeur et les attributs d'un `Set-Cookie`, attributs sans ordre ni casse. */
function lireSetCookie(entete: string): { valeur: string; attributs: Set<string> } {
  const [valeur = '', ...attributs] = entete.split(';').map((part) => part.trim());
  return { valeur, attributs: new Set(attributs.map((a) => a.toLowerCase())) };
}

describe('se déconnecter', () => {
  it('SC-01a — se déconnecter supprime la session en base et renvoie vers l’écran de connexion', async () => {
    const jeton = await semerSession();

    const reponse = await seDeconnecter(jeton);

    attendreLeRenvoiVersLaConnexion(reponse);
    expect(await sessionsEnBase()).toEqual([]);
  });

  it('SC-01b — la réponse efface le cookie de session, avec les attributs de sa pose', async () => {
    const jeton = await semerSession();

    const reponse = await seDeconnecter(jeton);

    const poses = reponse.headers.getSetCookie();
    expect(poses).toHaveLength(1);
    const efface = lireSetCookie(poses[0]);
    expect(efface.valeur).toBe('__Host-session=');
    const attributsDeLaPose = lireSetCookie(enteteCookieSession(jeton)).attributs;
    expect(attributsDeLaPose).toEqual(new Set(['path=/', 'httponly', 'secure', 'samesite=strict']));
    expect(efface.attributs).toEqual(new Set([...attributsDeLaPose, 'max-age=0']));
  });

  it('SC-01c — l’ancien cookie, rejoué, ne rouvre ni un écran ni une écriture', async () => {
    const jeton = await semerSession();
    expect((await demander('/admin/mes-pages', { jeton })).status, 'la session devrait ouvrir au départ').toBe(200);

    await seDeconnecter(jeton);

    const ecran = await demander('/admin/mes-pages', { jeton });
    expect(ecran.status).toBe(302);
    expect(ecran.headers.get('location')).toBe('/admin/connexion');
    expect((await demander('/admin/publication', { jeton, methode: 'POST' })).status).toBe(401);
  });

  it('SC-01d — une autre session ouverte reste ouverte', async () => {
    const jeton = await semerSession();
    const autre = await semerSession();

    await seDeconnecter(jeton);

    expect(await sessionsEnBase()).toEqual([autre]);
    expect((await demander('/admin/mes-pages', { jeton: autre })).status).toBe(200);
  });

  it('SC-01e — sans session, ou avec une session inconnue ou expirée, même renvoi sans erreur', async () => {
    const expiree = await semerSession(8 * UN_JOUR_MS);

    for (const jeton of [undefined, 'jeton-inconnu', expiree]) {
      attendreLeRenvoiVersLaConnexion(await seDeconnecter(jeton));
    }
  });

  it('SC-01f — demander l’adresse du geste par GET ne ferme pas la session', async () => {
    const jeton = await semerSession();

    const reponse = await demander(ROUTE, { jeton });

    expect(reponse.headers.getSetCookie()).toEqual([]);
    expect(await sessionsEnBase()).toEqual([jeton]);
  });

  it('SC-01g — un envoi venu d’un autre site est refusé, la session reste ouverte', async () => {
    const jeton = await semerSession();

    const reponse = await demander(ROUTE, { jeton, methode: 'POST', origine: 'https://autre-site.example' });

    expect(reponse.status).toBe(403);
    expect(reponse.headers.getSetCookie()).toEqual([]);
    expect(await sessionsEnBase()).toEqual([jeton]);
  });

  it('SC-01n — si la base ne peut pas fermer la session, l’écran le dit, le cookie reste, et le geste refait aboutit', async () => {
    const db = obtenirDB();
    const jeton = await semerSession();
    expect((await demander('/admin/mes-pages', { jeton })).status, 'la session devrait ouvrir au départ').toBe(200);

    let reponse: Response;
    await db.prepare('alter table sessions rename to sessions_hors_service').run();
    try {
      reponse = await seDeconnecter(jeton);
    } finally {
      await db.prepare('alter table sessions_hors_service rename to sessions').run();
    }

    expect(reponse.status).toBe(503);
    expect(reponse.headers.getSetCookie()).toEqual([]);
    const corps = await reponse.text();
    expect(texteVisible(corps)).toContain(
      "La déconnexion n'a pas pu se faire : votre administration est encore ouverte sur cet appareil. Réessayez dans quelques instants.",
    );
    expect(gestes(corps), 'l’écran devrait offrir le geste de nouveau').toHaveLength(1);
    expect(await sessionsEnBase()).toEqual([jeton]);

    attendreLeRenvoiVersLaConnexion(await seDeconnecter(jeton));
    expect(await sessionsEnBase()).toEqual([]);
  });
});

/** Le texte visible d'un fragment : sans balise, espaces unifiées. */
function texteVisible(html: string): string {
  return html
    .replace(/<[^<>]*>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Les formulaires de déconnexion d'un fragment, ouverture comprise. */
function gestes(html: string): string[] {
  return (html.match(/<form\b[^>]*>[\s\S]*?<\/form>/g) ?? []).filter((form) => form.includes(`action="${ROUTE}"`));
}

describe('le geste « Se déconnecter » dans les écrans', () => {
  it('SC-01h — chaque écran du cadre porte le geste après les rubriques, dans la barre et dans le tiroir, sans script', async () => {
    const jeton = await semerSession();

    for (const chemin of ['/admin/mes-pages', '/admin/pages/accueil', '/admin/reglages', '/admin/aide']) {
      const reponse = await demander(chemin, { jeton });
      expect(reponse.status, chemin).toBe(200);
      const corps = (await reponse.text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, '');
      const debutTiroir = corps.indexOf('<dialog');
      expect(debutTiroir, `${chemin} : tiroir absent`).toBeGreaterThan(0);

      for (const [zone, html] of [
        ['barre', corps.slice(0, debutTiroir)],
        ['tiroir', corps.slice(debutTiroir, corps.indexOf('</dialog>'))],
      ]) {
        const trouves = gestes(html);
        expect(trouves, `${chemin}, ${zone}`).toHaveLength(1);
        expect(trouves[0]).toMatch(/^<form\b[^>]*\bmethod="post"/);
        expect(trouves[0]).toMatch(/<button\b[^>]*\btype="submit"/);
        expect(texteVisible(trouves[0])).toBe(LIBELLE);
        expect(html.indexOf(trouves[0]), `${chemin}, ${zone} : après les rubriques`).toBeGreaterThan(
          html.indexOf('</nav>'),
        );
      }
    }
  });

  it('SC-01i — ni l’écran de connexion ni celui du code de secours ne portent le geste', async () => {
    for (const chemin of ['/admin/connexion', '/admin/reprise']) {
      const reponse = await demander(chemin);
      expect(reponse.status, chemin).toBe(200);
      const corps = await reponse.text();
      expect(corps).not.toContain(LIBELLE);
      expect(gestes(corps)).toEqual([]);
    }
  });
});
