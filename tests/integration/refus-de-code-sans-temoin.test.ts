/**
 * Change 033, ticket 01 — Le refus d'un code sans appareil dit le bon geste
 * (openspec/changes/…033-le-refus-sans-appareil-dit-le-bon-geste/, issue #518).
 *
 * Couture : requête HTTP réelle via `exports.default.fetch` contre le worker
 * de production, dans workerd, contre la vraie D1 locale, sans aucun double.
 * Un témoin expiré est un cookie que le navigateur n'envoie plus : la requête
 * part simplement sans lui.
 */
import { env, exports } from 'cloudflare:workers';
import { it, expect, beforeEach, afterEach } from 'vitest';
import { DUREE_DE_VIE_CODE_SECONDES } from '../../src/core/auth/code.ts';
import { placerAuDebutDUneHeure } from './outils-horloge.ts';

const URL_CONNEXION = 'https://example.com/admin/connexion';
const NOM_TEMOIN = 'identifiant-appareil';
const CODE_VALIDE = '10203040';
const CODE_INEXISTANT = '99999999';
const TEXTE_SANS_APPAREIL = 'Ce code ne peut pas être reconnu sur cet appareil : demandez un nouveau code.';
const TEXTE_INTROUVABLE = "Ce code n'est pas reconnu. Vérifiez-le et retapez-le.";

/** Les deux formes d'un témoin absent : non envoyé, ou envoyé vide. */
const SANS_TEMOIN: { cas: string; temoin: string | null }[] = [
  { cas: 'sans témoin', temoin: null },
  { cas: 'avec un témoin vide', temoin: '' },
];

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
async function appliquerSchema(): Promise<void> {
  const adresses = await import('../../migrations/0002_adresses_autorisees_et_codes_connexion.sql?raw');
  const sessions = await import('../../migrations/0003_sessions.sql?raw');
  const seuil = await import('../../migrations/0012_seuil_par_origine.sql?raw');
  for (const module of [adresses, sessions, seuil]) {
    for (const requete of separerRequetes(module.default)) {
      await obtenirDB().prepare(requete).run();
    }
  }
}

beforeEach(placerAuDebutDUneHeure);

/** Un code bon pour quinze minutes, demandé depuis un autre appareil que celui des soumissions. */
beforeEach(async () => {
  schemaApplique ??= appliquerSchema();
  await schemaApplique;
  const sel = 'sel-de-semis-033';
  const condense = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sel}:${CODE_VALIDE}`));
  const empreinte = Array.from(new Uint8Array(condense), (o) => o.toString(16).padStart(2, '0')).join('');
  const maintenant = Date.now();
  await obtenirDB()
    .prepare(
      'insert into codes_connexion (identifiant_appareil, empreinte, sel, creee_le, expire_le) values (?1, ?2, ?3, ?4, ?5)',
    )
    .bind('appareil-demandeur', empreinte, sel, maintenant, maintenant + DUREE_DE_VIE_CODE_SECONDES * 1000)
    .run();
});

afterEach(async () => {
  for (const table of ['comptes_seuil', 'fenetre_seuil', 'codes_connexion', 'sessions']) {
    await obtenirDB().prepare(`delete from ${table}`).run();
  }
});

async function lignes(table: string): Promise<Record<string, unknown>[]> {
  return (await obtenirDB().prepare(`select * from ${table}`).all()).results;
}

async function soumettreCode(code: string, temoin: string | null): Promise<Response> {
  return exports.default.fetch(
    new Request(URL_CONNEXION, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        origin: 'https://example.com',
        'cf-connecting-ip': '203.0.113.33',
        ...(temoin === null ? {} : { cookie: `${NOM_TEMOIN}=${temoin}` }),
      },
      body: `code=${encodeURIComponent(code)}`,
    }),
  );
}

/** Le texte du seul message de l'écran, balises retirées et apostrophes rétablies. */
function texteDuMessage(corps: string): string {
  const [, ...messages] = corps.split('data-slot="alert-description"');
  expect(messages).toHaveLength(1);
  const [message] = messages[0].slice(messages[0].indexOf('>') + 1).split('</div>');
  return message
    .replace(/<[^<>]*>/g, '')
    .replaceAll('&#39;', "'")
    .trim();
}

function entetesHorsDate(reponse: Response): [string, string][] {
  return Array.from(reponse.headers.entries()).filter(([cle]) => cle !== 'date');
}

it.each(SANS_TEMOIN)(
  'SC-01a — un code soumis $cas : l’écran dit de demander un nouveau code, jamais de retaper ni de changer d’appareil',
  async ({ temoin }) => {
    const reponse = await soumettreCode(CODE_VALIDE, temoin);

    expect(reponse.status).toBe(200);
    const corps = await reponse.text();
    expect(texteDuMessage(corps)).toBe(TEXTE_SANS_APPAREIL);
    expect(corps).not.toContain('retapez-le');
    expect(corps).not.toContain('revenez sur');
  },
);

it('SC-01b — sans témoin, un code valide d’un autre appareil et un code inexistant reçoivent la même réponse', async () => {
  const valide = await soumettreCode(CODE_VALIDE, null);
  const inexistant = await soumettreCode(CODE_INEXISTANT, null);

  expect([valide.status, inexistant.status]).toEqual([200, 200]);
  const corps = await valide.text();
  expect(texteDuMessage(corps)).toBe(TEXTE_SANS_APPAREIL);
  expect(await inexistant.text()).toBe(corps);
  expect(entetesHorsDate(inexistant)).toEqual(entetesHorsDate(valide));
});

it('SC-01c — un code inconnu soumis avec un témoin invite toujours à retaper, avec le même texte', async () => {
  const reponse = await soumettreCode(CODE_INEXISTANT, 'un-appareil');

  expect(reponse.status).toBe(200);
  expect(texteDuMessage(await reponse.text())).toBe(TEXTE_INTROUVABLE);
});

it.each(SANS_TEMOIN)(
  'SC-01d — un code valide soumis $cas n’ouvre aucune session, n’est pas consommé, et aucun témoin n’est posé',
  async ({ temoin }) => {
    const reponse = await soumettreCode(CODE_VALIDE, temoin);

    expect(reponse.status).toBe(200);
    expect(reponse.headers.getSetCookie()).toEqual([]);
    expect(await lignes('sessions')).toHaveLength(0);
    const [code] = await lignes('codes_connexion');
    expect(code.utilise_le).toBeNull();
    expect(code.essais).toBe(0);
  },
);

it('SC-01e — le refus d’un code soumis sans témoin ne porte aucun terme de développeur', async () => {
  const message = texteDuMessage(await (await soumettreCode(CODE_VALIDE, null)).text()).toLowerCase();

  expect(message).toContain('demandez un nouveau code');
  for (const terme of ['cookie', 'témoin', 'session', 'identifiant', 'navigateur', 'token', 'requête', 'serveur']) {
    expect(message).not.toContain(terme);
  }
});
