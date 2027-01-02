/**
 * Ticket 01 du change 032, SC-01l — Aucun écran gardé n'est conservé par le navigateur : après une
 * déconnexion, « Précédent » redemande l'écran au serveur, qui renvoie vers la connexion.
 *
 * Couture : requête HTTP réelle via `exports.default.fetch`, base aux migrations du dépôt. La liste
 * des écrans gardés vient des sources : un écran neuf fait échouer le test tant que son adresse
 * n'est pas donnée ici. Le retour par « Précédent » se constate au navigateur (CT-57.3).
 */
import { env, exports } from 'cloudflare:workers';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const ORIGINE = 'https://example.com';
const SESSION = 'session-sans-cache';
const ID_DEMANDE = 'demande-sans-cache';
const ID_IMAGE = 'image-sans-cache';

const SOURCES = import.meta.glob<string>('/src/pages/admin/**/*.astro', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const MIGRATIONS = import.meta.glob<string>('/migrations/*.sql', { query: '?raw', import: 'default', eager: true });

/** L'adresse à demander pour chaque écran gardé. L'accueil n'y est pas : il ne fait que renvoyer. */
const ADRESSES: Readonly<Record<string, string>> = {
  'adresse-e-mail': '/admin/adresse-e-mail',
  aide: '/admin/aide',
  'apercu/[...slug]': '/admin/apercu/tarifs',
  'code-de-secours': '/admin/code-de-secours',
  demandes: '/admin/demandes',
  'demandes/[id]': `/admin/demandes/${ID_DEMANDE}`,
  formulaires: '/admin/formulaires',
  'formulaires/[id]': '/admin/formulaires/devis-gateau',
  medias: '/admin/medias',
  'medias/[id]': `/admin/medias/${ID_IMAGE}`,
  'mes-pages': '/admin/mes-pages',
  'pages/[slug]': '/admin/pages/accueil',
  publier: '/admin/publier',
  reglages: '/admin/reglages',
};

/** Les écrans que les sources gardent : sans session, ils renvoient vers la connexion. */
function ecransGardes(): string[] {
  return Object.entries(SOURCES)
    .filter(([, source]) => source.includes('if (!session)'))
    .map(([chemin]) => chemin.replace('/src/pages/admin/', '').replace(/\.astro$/, ''))
    .filter((ecran) => ecran !== 'index');
}

interface InstructionLike {
  bind(...valeurs: unknown[]): InstructionLike;
  run(): Promise<unknown>;
}

const obtenirDB = (): { prepare(query: string): InstructionLike } =>
  (env as unknown as { DB: { prepare(query: string): InstructionLike } }).DB;

function demander(chemin: string, jeton?: string): Promise<Response> {
  return exports.default.fetch(
    new Request(`${ORIGINE}${chemin}`, {
      redirect: 'manual',
      headers: jeton === undefined ? {} : { cookie: `__Host-session=${jeton}` },
    }),
  );
}

beforeAll(async () => {
  const db = obtenirDB();
  const parNumero = Object.entries(MIGRATIONS).sort(([a], [b]) => a.localeCompare(b));
  for (const [, sql] of parNumero) {
    const requetes = sql
      .split('\n')
      .map((ligne) => ligne.replace(/--.*/, ''))
      .join('\n')
      .split(';')
      .map((requete) => requete.trim())
      .filter(Boolean);
    for (const requete of requetes) await db.prepare(requete).run();
  }
  const maintenant = Date.now();
  await db
    .prepare('insert into sessions (id, identifiant_appareil, creee_le) values (?1, ?2, ?3)')
    .bind(SESSION, 'appareil-de-test', maintenant)
    .run();
  await db
    .prepare(
      `insert into demandes (id, formulaire_id, formulaire_nom, suite, etat, recue_le, page_titre, total, contact, detail, courriel)
       values (?1, 'devis-gateau', 'Devis gâteau', 'a-renseigner', 'presente', ?2, 'Contact', 4000, 'marie@exemple.fr', '[]', 'parti')`,
    )
    .bind(ID_DEMANDE, maintenant)
    .run();
  await db
    .prepare(
      `insert into medias (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le)
       values (?1, 'photo.png', 'png', 10, 10, 4, ?2, ?3)`,
    )
    .bind(ID_IMAGE, new Uint8Array([1, 2, 3, 4]), maintenant)
    .run();
});

afterAll(async () => {
  const db = obtenirDB();
  for (const table of ['sessions', 'demandes', 'medias']) await db.prepare(`delete from ${table}`).run();
});

describe('les écrans gardés ne sont pas conservés par le navigateur', () => {
  it('SC-01l — la liste des adresses couvre exactement les écrans gardés des sources', () => {
    expect(new Set(ecransGardes())).toEqual(new Set(Object.keys(ADRESSES)));
  });

  it.each(Object.entries(ADRESSES))('SC-01l — %s répond « no-store », et renvoie à la connexion sans session', async (_, adresse) => {
    const reponse = await demander(adresse, SESSION);

    expect(reponse.status).toBe(200);
    expect(reponse.headers.get('content-type')).toContain('text/html');
    expect(reponse.headers.get('cache-control')).toBe('no-store');

    const sansSession = await demander(adresse);
    expect(sansSession.status).toBe(302);
    expect(sansSession.headers.get('location')).toBe('/admin/connexion');
  });

  it('SC-01l — les octets d’une image de l’administration gardent leur politique de cache', async () => {
    const reponse = await demander(`/admin/medias/${ID_IMAGE}/octets`, SESSION);

    expect(reponse.status).toBe(200);
    expect(reponse.headers.get('content-type')).toBe('image/png');
    expect(reponse.headers.get('cache-control')).toBeNull();
  });
});
