/**
 * Ticket 03 du change 025 — L'écran « Aide » s'ouvre depuis Réglages et dit comment publier, comme
 * le dossier (openspec/changes/025-dossier-d-instance/tickets/03-*.md).
 *
 * Couture : requête HTTP réelle via `exports.default.fetch` contre le worker compilé, dans
 * `workerd`, avec et sans session semée en D1 (même patron que `ecran-reglages.test.ts`).
 */
import { env, exports } from 'cloudflare:workers';
import { describe, it, expect, afterEach } from 'vitest';

const NOM_COOKIE_SESSION = '__Host-session';
const TITRE_PARTIE = 'Mettre votre site à jour';

const PUBLICATION = import.meta.glob<string>('/docs/dossier-d-instance/publication.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

interface InstructionLike {
  bind(...valeurs: unknown[]): { run(): Promise<unknown> };
  run(): Promise<unknown>;
}

interface DBLike {
  prepare(query: string): InstructionLike;
}

function obtenirDB(): DBLike {
  return (env as unknown as { DB: DBLike }).DB;
}

let schemaPret: Promise<void> | null = null;
async function assurerSchema(): Promise<DBLike> {
  const db = obtenirDB();
  schemaPret ??= (async () => {
    const module = await import('../../migrations/0003_sessions.sql?raw');
    const requetes = module.default
      .split('\n')
      .map((ligne) => ligne.replace(/--.*/, ''))
      .join('\n')
      .split(';')
      .map((requete) => requete.trim())
      .filter(Boolean);
    for (const requete of requetes) {
      await db.prepare(requete).run();
    }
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
  try {
    await obtenirDB().prepare('delete from sessions').run();
  } catch (erreur) {
    console.warn('nettoyage D1 ignoré (schéma absent) :', erreur);
  }
});

async function semerSessionValide(): Promise<string> {
  const db = await assurerSchema();
  const id = `session-aide-${crypto.randomUUID()}`;
  const maintenant = Date.now();
  await db
    .prepare('insert into sessions (id, identifiant_appareil, creee_le, dernier_usage_le) values (?1, ?2, ?3, ?4)')
    .bind(id, 'appareil-de-test', maintenant, maintenant)
    .run();
  return id;
}

async function accederA(route: string, cookieSession?: string): Promise<Response> {
  return exports.default.fetch(
    new Request(`https://example.com${route}`, {
      redirect: 'manual',
      headers: cookieSession === undefined ? {} : { cookie: `${NOM_COOKIE_SESSION}=${cookieSession}` },
    }),
  );
}

/** Le contenu (<main>) d'un écran demandé avec une session ouverte. */
async function ouvrir(route: string): Promise<{ corps: string; main: string }> {
  const reponse = await accederA(route, await semerSessionValide());
  expect(reponse.status, `${route} devrait répondre 200`).toBe(200);
  const corps = await reponse.text();
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(corps)?.[1];
  if (main === undefined) throw new Error(`${route} : contenu (<main>) absent`);
  return { corps, main };
}

/** Le texte visible, normalisé : sans balise ni marque Markdown, apostrophes et espaces unifiées. */
function normaliser(texte: string): string {
  return texte
    .replace(/<[^<>]*>/g, '')
    .replace(/\[([^[\]]*)\]\([^()]*\)/g, '$1')
    .replace(/\*\*|__|[*`]/g, '')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/&#39;|&#x27;|&apos;|&rsquo;|’/gi, "'")
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&amp;/g, '&')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Les étapes de l'écran : les éléments de la liste numérotée de la partie « Mettre votre site à jour ». */
function etapesDeLEcran(main: string): string[] {
  const partie = main.split(/(?=<h2[\s>])/).find((bloc) => {
    const titre = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(bloc)?.[1];
    return titre !== undefined && normaliser(titre) === TITRE_PARTIE;
  });
  expect(partie, `partie « ${TITRE_PARTIE} » absente de l'écran`).toBeDefined();
  const liste = /<ol[^>]*>([\s\S]*?)<\/ol>/.exec(partie ?? '')?.[1];
  expect(liste, 'liste numérotée des étapes absente').toBeDefined();
  return [...(liste ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => normaliser(m[1]));
}

/** Les étapes numérotées du dossier, lignes de suite (en retrait) comprises. */
function etapesDuDossier(): string[] {
  const texte = Object.values(PUBLICATION).join('');
  expect(texte, 'docs/dossier-d-instance/publication.md absent : la partie reste à écrire').not.toBe('');
  const etapes: string[] = [];
  let dansUneEtape = false;
  for (const ligne of texte.split(/\r?\n/)) {
    const debut = /^\s*\d+\.\s+(\S.*)$/.exec(ligne);
    if (debut) {
      etapes.push(debut[1]);
      dansUneEtape = true;
    } else if (dansUneEtape && /^\s+\S/.test(ligne)) {
      etapes[etapes.length - 1] += ` ${ligne.trim()}`;
    } else {
      dansUneEtape = false;
    }
  }
  return etapes.map(normaliser);
}

describe("l'écran « Aide »", () => {
  it("SC-03a — l'écran Réglages porte un lien « Aide » qui ouvre l'écran « Aide »", async () => {
    const reglages = await ouvrir('/admin/reglages');

    const liens = [...reglages.main.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
      attributs: m[1],
      href: /href="([^"]*)"/.exec(m[1])?.[1],
      classes: /class="([^"]*)"/.exec(m[1])?.[1],
      texte: normaliser(m[2]),
    }));
    const aide = liens.find((l) => l.texte === 'Aide');
    expect(aide, 'lien « Aide » absent de l’écran Réglages').toBeDefined();

    // Après « Code de secours » et « Adresse e-mail », de la même forme qu'eux.
    const hrefs = liens.map((l) => l.href);
    expect(hrefs.slice(-3)).toEqual(['/admin/code-de-secours', '/admin/adresse-e-mail', aide?.href]);
    expect(aide?.classes).toBe(liens.find((l) => l.href === '/admin/adresse-e-mail')?.classes);

    // Le menu des rubriques ne change pas.
    const menu = /<aside[^>]*aria-label="Menu de l'administration"[^>]*>([\s\S]*?)<\/aside>/.exec(reglages.corps)?.[1];
    expect(menu).toBeDefined();
    expect(menu).not.toContain(`href="${aide?.href ?? ''}"`);

    const ecran = await ouvrir(aide?.href ?? '');
    expect(ecran.main).toMatch(/<h1[^>]*>\s*Aide\s*<\/h1>/);
  });

  it("SC-03b — un visiteur sans session qui demande l'écran « Aide » est renvoyé vers la connexion", async () => {
    await assurerSchema();

    const reponse = await accederA('/admin/aide');

    expect(reponse.status).toBeGreaterThanOrEqual(300);
    expect(reponse.status).toBeLessThan(400);
    expect(reponse.headers.get('location')).toContain('/admin/connexion');
    expect(await reponse.text()).not.toContain(TITRE_PARTIE);
  });

  it("SC-03c — avec une session ouverte, la réponse du serveur porte déjà tout le texte de l'aide, sans attendre un script", async () => {
    const { main } = await ouvrir('/admin/aide');

    expect(main).toMatch(/<h1[^>]*>\s*Aide\s*<\/h1>/);
    const etapes = etapesDeLEcran(main);
    expect(etapes.length).toBeGreaterThanOrEqual(4);
    expect(etapes.length).toBeLessThanOrEqual(6);
    for (const etape of etapes) {
      expect(etape.match(/[.!?…](?=\s|$)/g) ?? [], `une phrase par étape : « ${etape} »`).toHaveLength(1);
    }
    // Lien de retour vers les réglages.
    expect(main).toMatch(/<a[^>]*href="\/admin\/reglages"[^>]*>\s*Retour aux réglages\s*<\/a>/);
    // Niveaux de titres continus, à partir du titre de l'écran.
    const niveaux = [...main.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    expect(niveaux[0]).toBe(1);
    niveaux.slice(1).forEach((niveau, i) => {
      expect(niveau).toBeGreaterThan(1);
      expect(niveau - niveaux[i]).toBeLessThanOrEqual(1);
    });
    // Rien n'attend un script : ni îlot, ni script, ni contenu masqué dans l'écran.
    expect(main).not.toMatch(/<astro-island|<script|<template|\shidden[\s=>]/);
  });

  it("SC-03d — les étapes de publication de l'écran « Aide » et celles du modèle de dossier sont identiques", async () => {
    const dossier = etapesDuDossier();
    const { main } = await ouvrir('/admin/aide');

    const ecran = etapesDeLEcran(main);

    expect(ecran.length).toBeGreaterThan(0);
    expect(dossier).toEqual(ecran);
  });
});
