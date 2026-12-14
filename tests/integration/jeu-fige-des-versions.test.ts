/**
 * Change 023, ticket 06 — La version en cours relit sans perte ce qu'une version livrée a laissé
 * (ADR-0037, FR-106, SC-008).
 *
 * Le jeu figé de `v0.1.1` (`tests/fixtures/versions/v0.1.1/`) est une base garnie au niveau de la
 * première version livrée, plus le contenu de dépôt qu'elle écrivait. Chaque cas monte la base à ce
 * niveau, joue le jeu, applique les mises à niveau qui suivent (aucune aujourd'hui : le test devient
 * mordant à la première ajoutée), puis relit par les modules du produit et compare à des valeurs
 * écrites ici, jamais relues du jeu. D1 réelle locale, aucun double (ADR-0014).
 */
import { env } from 'cloudflare:workers';
import { it, expect, afterEach } from 'vitest';
import { obtenirBrouillon } from '../../src/platform/brouillons/magasin.ts';
import { obtenirBrouillonsReglages } from '../../src/platform/reglages/magasin.ts';
import { obtenirBrouillonFormulaire } from '../../src/platform/formulaires/magasin.ts';
import {
  obtenirPublieEmplacements,
  obtenirPubliesReglages,
  obtenirPublieFormulaire,
} from '../../src/platform/publication/magasin-publie.ts';
import {
  listerImagesPourDepot,
  listerMediasBrouillon,
  obtenirMediaBrouillon,
} from '../../src/platform/medias/magasin.ts';
import { compterDemandes, listerDemandes, obtenirDemande } from '../../src/platform/demandes/magasin.ts';
import { lireAdresseAutorisee } from '../../src/platform/auth/magasin.ts';
import { lireEtatCodeDeSecours, ouvrirSessionParCodeDeSecours } from '../../src/platform/auth/code-de-secours.ts';
import { construirePageAvecEmplacements, trierPagesDeclarees } from '../../src/core/pages/declaration.ts';
import { lireReglagesDeclares } from '../../src/core/reglages/declaration.ts';
import { lireFormulairesDeclares } from '../../src/core/formulaires/declaration.ts';
import { lireFicheMedia } from '../../src/core/medias/fiche.ts';

const DELAI_TEST_MS = 60_000;

const MIGRATIONS = import.meta.glob('../../migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const NIVEAU: Partial<Record<string, { version: string; migrations: string[] }>> = import.meta.glob('../fixtures/versions/v0.1.1/niveau.json', {
  import: 'default',
  eager: true,
});
const BASE = import.meta.glob('../fixtures/versions/v0.1.1/base.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const DEPOT_JSON = import.meta.glob('../fixtures/versions/v0.1.1/content/**/*.json', {
  import: 'default',
  eager: true,
});
const DEPOT_TEXTE = import.meta.glob('../fixtures/versions/v0.1.1/content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const RACINE_DEPOT = '../fixtures/versions/v0.1.1/content/';
const CHEMIN_NIVEAU = '../fixtures/versions/v0.1.1/niveau.json';
const CHEMIN_BASE = '../fixtures/versions/v0.1.1/base.sql';

// Le code de secours d'essai : les vingt-six premiers signes de l'alphabet Crockford, composé ici.
const CODE_DE_SECOURS = ['0123456789', 'ABCDEFGH', 'JKMN', 'PQRS'].join('');
// La marque de publication du dépôt, composée à l'exécution (forme de clé).
const MARQUE_DEPOT = ['0011', '2233', '4455', '6677', '8899', 'aabb', 'ccdd', 'eeff'].join('');

const IMAGE_FACADE = '86eba6d4-6333-42b2-bd32-cedb8144e34e';
const IMAGE_TARTE = '116e6cb4-e6c3-43fd-a70c-4dee6d4c3191';
const IMAGE_MARIAGE = 'e2a065a1-59f5-4e0e-95c6-70a77ae689cc';
const DEMANDE_RETIREE = '7a8b9c0d-1e2f-4a3b-9c4d-5e6f7a8b9c0d';

// Les tables qui ne portent pas de contenu de l'éditrice : état de service, jamais garnies par le jeu.
const TABLES_DE_SERVICE = [
  'sessions',
  'codes_connexion',
  'fenetre_seuil',
  'comptes_seuil',
  'remplacement_adresse',
  'codes_remplacement',
  'messages_remplacement',
  'publication',
];

function separerRequetes(sql: string): string[] {
  return sql
    .split('\n')
    .map((ligne) => ligne.replace(/--.*/, ''))
    .join('\n')
    .split(';')
    .map((requete) => requete.trim())
    .filter(Boolean);
}

function texteDe(carte: Partial<Record<string, string>>, chemin: string): string {
  const texte = carte[chemin];
  if (texte === undefined) throw new Error(`Fichier absent : ${chemin}`);
  return texte;
}

function nomDuFichier(chemin: string): string {
  return chemin.slice(chemin.lastIndexOf('/') + 1);
}

/** Les mises à niveau du dépôt que la version livrée ne portait pas, dans l'ordre. */
function misesANiveauSuivantes(): string[] {
  const portees = new Set((NIVEAU[CHEMIN_NIVEAU] ?? { migrations: [] }).migrations);
  return Object.keys(MIGRATIONS)
    .map(nomDuFichier)
    .filter((nom) => !portees.has(nom))
    .sort((a, b) => a.localeCompare(b));
}

async function executer(requetes: readonly string[], tolererRejeu = false): Promise<void> {
  for (const requete of requetes) {
    try {
      await env.DB.prepare(requete).run();
    } catch (erreur) {
      const message = erreur instanceof Error ? erreur.message : String(erreur);
      if (!tolererRejeu || !/already exists|duplicate column/i.test(message)) throw erreur;
    }
  }
}

async function appliquerMisesANiveau(noms: readonly string[], tolererRejeu = false): Promise<void> {
  for (const nom of noms) {
    const chemin = Object.keys(MIGRATIONS).find((c) => nomDuFichier(c) === nom);
    if (chemin === undefined) throw new Error(`Mise à niveau absente : ${nom}`);
    await executer(separerRequetes(texteDe(MIGRATIONS, chemin)), tolererRejeu);
  }
}

async function effacerLaBase(): Promise<void> {
  const tables = await env.DB.prepare(
    "select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '_cf_%' and name not like 'd1_%'",
  ).all();
  for (const { name } of tables.results as { name: string }[]) {
    await env.DB.prepare(`drop table if exists ${name}`).run();
  }
}

/** Arrange : la base au niveau de la version livrée, le jeu joué, puis les mises à niveau suivantes. */
async function monterLaBase(): Promise<void> {
  await effacerLaBase();
  const niveau = NIVEAU[CHEMIN_NIVEAU];
  if (niveau === undefined) throw new Error('niveau.json absent');
  await appliquerMisesANiveau(niveau.migrations);
  await executer(separerRequetes(texteDe(BASE, CHEMIN_BASE)));
  await appliquerMisesANiveau(misesANiveauSuivantes());
}

afterEach(async () => {
  await effacerLaBase();
});

function enObjet(carte: ReadonlyMap<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(carte);
}

async function relireLesBrouillons(): Promise<{
  pages: Record<string, Record<string, unknown>>;
  reglages: unknown;
  formulaires: Record<string, unknown>;
}> {
  return {
    pages: {
      accueil: enObjet(await obtenirBrouillon(env.DB, 'accueil')),
      tarifs: enObjet(await obtenirBrouillon(env.DB, 'tarifs')),
    },
    reglages: await obtenirBrouillonsReglages(env.DB),
    formulaires: {
      'devis-gateau': await obtenirBrouillonFormulaire(env.DB, 'devis-gateau'),
      'devis-atelier': await obtenirBrouillonFormulaire(env.DB, 'devis-atelier'),
    },
  };
}

async function relireLePublie(): Promise<{
  pages: Record<string, Record<string, unknown>>;
  reglages: unknown;
  formulaire: unknown;
}> {
  return {
    pages: {
      accueil: enObjet(await obtenirPublieEmplacements(env.DB, 'accueil')),
      tarifs: enObjet(await obtenirPublieEmplacements(env.DB, 'tarifs')),
    },
    reglages: await obtenirPubliesReglages(env.DB),
    formulaire: await obtenirPublieFormulaire(env.DB, 'devis-gateau'),
  };
}

async function relireLesDemandes(): Promise<unknown> {
  const retirees = await env.DB.prepare('select * from demandes where id = ?1').bind(DEMANDE_RETIREE).all();
  return {
    liste: await listerDemandes(env.DB),
    nombre: await compterDemandes(env.DB),
    retiree: { lue: await obtenirDemande(env.DB, DEMANDE_RETIREE), ligne: retirees.results },
  };
}

async function relireLesImages(): Promise<unknown> {
  return {
    pourDepot: await listerImagesPourDepot(env.DB),
    liste: await listerMediasBrouillon(env.DB, new Set(), undefined, new Set()),
  };
}

/** Tout ce que le jeu garde, relu par les modules du produit — sans le geste qui consomme le code de secours. */
async function toutRelire(): Promise<unknown> {
  return {
    brouillons: await relireLesBrouillons(),
    publie: await relireLePublie(),
    images: await relireLesImages(),
    demandes: await relireLesDemandes(),
    adresse: await lireAdresseAutorisee(env.DB),
    codeDeSecours: await lireEtatCodeDeSecours(env.DB),
  };
}

const BROUILLONS_ATTENDUS = {
  pages: {
    accueil: {
      presentation: {
        nature: 'texte-riche',
        markdown: "Bienvenue à l'atelier **Les Tilleuls** : gâteaux de fête, entremets et pièces montées.",
      },
      'bouton-devis': { nature: 'bouton-action', libelle: 'Commander un gâteau', destination: '/contact' },
      'galerie-realisations': { nature: 'galerie', mediaIds: [IMAGE_MARIAGE, IMAGE_TARTE, IMAGE_FACADE] },
    },
    tarifs: {
      presentation: { nature: 'texte-riche', markdown: 'Nos gâteaux sont proposés à partir de **20 euros**.' },
    },
  },
  reglages: {
    coordonnees: {
      telephone: '01 98 76 54 33',
      courriel: 'atelier@exemple.invalid',
      adresse: '3 rue des Tilleuls, 75000 Paris',
    },
    reseaux: [
      { nom: 'Instagram', lien: 'https://www.instagram.com/atelier-des-tilleuls' },
      { nom: 'Facebook', lien: 'https://www.facebook.com/atelier-des-tilleuls' },
    ],
    mention:
      'Les informations saisies servent uniquement à répondre à votre demande, et ne sont jamais transmises à des tiers.',
  },
  formulaires: {
    // Option 2 renommée, option 3 retirée, option 4 ajoutée : le brouillon porte toute la liste (ADR-0026).
    'devis-gateau': {
      champs: {
        parfum: [
          { id: 'o1', libelle: 'Vanille', prix: 850 },
          { id: 'o2', libelle: 'Chocolat noir', prix: 980 },
          { id: 'o4', libelle: 'Pistache', prix: 1100 },
        ],
      },
      derniersNumeros: { parfum: 4 },
    },
    'devis-atelier': undefined,
  },
};

const PUBLIE_ATTENDU = {
  pages: {
    accueil: {
      presentation: {
        nature: 'texte-riche',
        markdown: "Bienvenue à l'atelier **Les Tilleuls** : des gâteaux faits maison, sur commande.",
      },
      'video-presentation': { nature: 'lien-video', lien: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      'bouton-devis': { nature: 'bouton-action', libelle: 'Demander un devis', destination: '/contact' },
      'image-hero': { nature: 'image', mediaId: IMAGE_FACADE },
      'galerie-realisations': { nature: 'galerie', mediaIds: [IMAGE_TARTE, IMAGE_FACADE] },
    },
    tarifs: {
      presentation: { nature: 'texte-riche', markdown: 'Nos gâteaux sont proposés à partir de **18 euros**.' },
    },
  },
  reglages: {
    coordonnees: {
      telephone: '01 98 76 54 32',
      courriel: 'atelier@exemple.invalid',
      adresse: '3 rue des Tilleuls, 75000 Paris',
    },
    reseaux: [{ nom: 'Instagram', lien: 'https://www.instagram.com/atelier-des-tilleuls' }],
    mention: 'Les informations saisies servent uniquement à répondre à votre demande.',
  },
  formulaire: {
    champs: {
      parfum: [
        { id: 'o1', libelle: 'Vanille', prix: 850 },
        { id: 'o2', libelle: 'Chocolat', prix: 950 },
        { id: 'o3', libelle: 'Fraise', prix: 1000 },
      ],
    },
    derniersNumeros: { parfum: 3 },
  },
};

const IMAGES_ATTENDUES_POUR_DEPOT = [
  {
    id: IMAGE_MARIAGE,
    nomOrigine: 'mariage-trois-etages.png',
    format: 'png',
    largeur: 800,
    hauteur: 600,
    description: 'Pièce montée à trois étages',
    publiee: false,
    empreinteDepot: null,
  },
  {
    id: IMAGE_TARTE,
    nomOrigine: 'tarte-aux-fraises.png',
    format: 'png',
    largeur: 1200,
    hauteur: 800,
    description: 'Tarte aux fraises décorée de pétales',
    publiee: true,
    empreinteDepot: 'e9d71f5ee7c92d6dc9e92ffdad17b8bd49418f98',
  },
  {
    id: IMAGE_FACADE,
    nomOrigine: 'facade-atelier.png',
    format: 'png',
    largeur: 1600,
    hauteur: 900,
    description: "La façade de l'atelier un matin d'hiver",
    publiee: true,
    empreinteDepot: '86f7e437faa5a7fce15d1ddcb9eaeaea377667b8',
  },
];

const DEMANDES_ATTENDUES = [
  {
    id: '0c1d2e3f-4a5b-4c6d-8e7f-90a1b2c3d4e5',
    recueLe: 1796811400000,
    formulaireId: 'devis-gateau',
    formulaireNom: 'Devis gâteau',
    pageTitre: 'Accueil',
    contact: 'Alex Fictif, alex@exemple.invalid',
    total: 1800,
    suite: 'sans-suite',
    courriel: 'parti',
  },
  {
    id: 'd22d9f47-2a0d-4b04-80b5-48742f4b6dc0',
    recueLe: 1796811200000,
    formulaireId: 'devis-atelier',
    formulaireNom: 'Devis atelier',
    pageTitre: 'Contact',
    contact: 'Claude Inventé, claude@exemple.invalid',
    total: null,
    suite: 'commande',
    courriel: 'parti',
  },
  {
    id: '63e58140-68e2-4ad3-bc2f-1824e55790c6',
    recueLe: 1796811000000,
    formulaireId: 'devis-gateau',
    formulaireNom: 'Devis gâteau',
    pageTitre: 'Accueil',
    contact: 'Dominique Essai, dominique@exemple.invalid',
    total: 3850,
    suite: 'devis-envoye',
    courriel: 'parti',
  },
  {
    id: '2a4ae709-e69b-40bd-9fbc-d0902fe64190',
    recueLe: 1796810800000,
    formulaireId: 'devis-gateau',
    formulaireNom: 'Devis gâteau',
    pageTitre: 'Accueil',
    contact: 'Camille Exemple, camille@exemple.invalid',
    total: 2650,
    suite: 'a-renseigner',
    courriel: 'non-parti',
  },
];

it(
  'SC-06a — les brouillons de page, de réglage et de formulaire sont lus avec la valeur qu’ils avaient',
  async () => {
    await monterLaBase();

    const brouillons = await relireLesBrouillons();

    expect(brouillons).toEqual(BROUILLONS_ATTENDUS);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06a — le brouillon d’un champ à choix porte toute sa liste, et le numéro retenu d’un autre formulaire reste',
  async () => {
    await monterLaBase();

    const brouillon = await obtenirBrouillonFormulaire(env.DB, 'devis-gateau');
    const retenus = await env.DB.prepare('select formulaire, champ, dernier from numeros_options').all();

    expect(Object.keys(brouillon?.champs ?? {})).toEqual(['parfum']);
    expect(brouillon?.champs.parfum).toHaveLength(3);
    expect(retenus.results).toEqual([{ formulaire: 'devis-atelier', champ: 'niveau', dernier: 5 }]);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06b — l’état publié de chaque page, réglage et formulaire est lu avec la valeur qu’il avait',
  async () => {
    await monterLaBase();

    const publie = await relireLePublie();

    expect(publie).toEqual(PUBLIE_ATTENDU);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06c — chaque image est retrouvée avec son nom d’origine, ses dimensions et sa description',
  async () => {
    await monterLaBase();

    const images = await listerImagesPourDepot(env.DB);
    const liste = await listerMediasBrouillon(env.DB, new Set(), undefined, new Set());
    const effacees = await env.DB.prepare('select id, effacee_le from medias_effacees').all();

    expect(images).toEqual(IMAGES_ATTENDUES_POUR_DEPOT);
    expect(liste.map(({ id, nomAffichage, description }) => ({ id, nomAffichage, description }))).toEqual([
      { id: IMAGE_MARIAGE, nomAffichage: 'Gâteau de mariage', description: 'Pièce montée à trois étages' },
      { id: IMAGE_TARTE, nomAffichage: 'tarte-aux-fraises.png', description: 'Tarte aux fraises décorée de pétales' },
      { id: IMAGE_FACADE, nomAffichage: "Façade de l'atelier", description: "La façade de l'atelier un matin d'hiver" },
    ]);
    expect(effacees.results).toEqual([{ id: 'ff5fb9c0-b3ce-4b34-81ea-4960ecad6a32', effacee_le: 1796724600000 }]);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06c — les octets d’une image sont relus : vidés pour la publiée, intacts pour les autres',
  async () => {
    await monterLaBase();

    const facade = await obtenirMediaBrouillon(env.DB, IMAGE_FACADE);
    const mariage = await obtenirMediaBrouillon(env.DB, IMAGE_MARIAGE);

    expect(facade?.format).toBe('png');
    expect(facade?.octets.length).toBe(0);
    expect(mariage?.format).toBe('png');
    expect(Array.from(mariage?.octets.slice(0, 4) ?? [])).toEqual([0x89, 0x50, 0x4e, 0x47]);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06d — chaque demande est retrouvée avec sa suite, et la demande retirée ne garde que ses cinq colonnes',
  async () => {
    await monterLaBase();

    const liste = await listerDemandes(env.DB);
    const nombre = await compterDemandes(env.DB);
    const lue = await obtenirDemande(env.DB, '63e58140-68e2-4ad3-bc2f-1824e55790c6');
    const retiree = await obtenirDemande(env.DB, DEMANDE_RETIREE);
    const ligne = await env.DB.prepare('select * from demandes where id = ?1').bind(DEMANDE_RETIREE).all();

    expect(liste).toEqual(DEMANDES_ATTENDUES);
    expect(nombre).toBe(4);
    expect(lue?.detail).toBe('Parfum : Chocolat / Nombre de parts : 20 parts');
    expect(retiree).toBeNull();
    expect(ligne.results).toEqual([
      {
        id: DEMANDE_RETIREE,
        formulaire_id: 'devis-gateau',
        formulaire_nom: 'Devis gâteau',
        suite: 'commande',
        etat: 'retiree',
        recue_le: null,
        page_titre: null,
        total: null,
        contact: null,
        detail: null,
        courriel: null,
      },
    ]);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06d — la base refuse toujours qu’une demande retirée porte une donnée du visiteur (I17)',
  async () => {
    await monterLaBase();

    const ecriture = env.DB.prepare('update demandes set contact = ?1 where id = ?2')
      .bind('Quelqu’un, quelqu-un@exemple.invalid', DEMANDE_RETIREE)
      .run();

    await expect(ecriture).rejects.toThrow();
  },
  DELAI_TEST_MS,
);

it(
  'SC-06e — l’adresse autorisée est la même et le moyen de reprise est toujours accepté',
  async () => {
    await monterLaBase();

    const adresse = await lireAdresseAutorisee(env.DB);
    const etat = await lireEtatCodeDeSecours(env.DB);
    const ouverture = await ouvrirSessionParCodeDeSecours(env.DB, CODE_DE_SECOURS, 'appareil-de-test', 1796900000000);
    const refus = await ouvrirSessionParCodeDeSecours(env.DB, CODE_DE_SECOURS, 'appareil-de-test', 1796900001000);

    expect(adresse).toBe('proprietaire@exemple.invalid');
    expect(etat).toEqual({ enPlace: true, depuis: 1796724000000 });
    expect(ouverture.reussi).toBe(true);
    expect(refus.reussi).toBe(false);
  },
  DELAI_TEST_MS,
);

it(
  'SC-06e — un autre code que celui du jeu n’ouvre rien',
  async () => {
    await monterLaBase();

    const ouverture = await ouvrirSessionParCodeDeSecours(env.DB, 'ZZZZZZZZZZZZZZZZZZZZZZZZZZ', 'appareil-de-test', 1796900000000);

    expect(ouverture.reussi).toBe(false);
  },
  DELAI_TEST_MS,
);

it('SC-06f — chaque page, réglage et formulaire du dépôt est lu sans refus, avec la valeur publiée', () => {
  const json = (chemin: string): unknown => DEPOT_JSON[RACINE_DEPOT + chemin];
  const texte = (chemin: string): string => texteDe(DEPOT_TEXTE, RACINE_DEPOT + chemin);

  const pages = trierPagesDeclarees([
    { slug: 'accueil', contenu: json('pages/accueil/page.json') },
    { slug: 'tarifs', contenu: json('pages/tarifs/page.json') },
  ]);
  const accueil = construirePageAvecEmplacements(
    json('pages/accueil/page.json'),
    new Map([['presentation', texte('pages/accueil/presentation.md')]]),
  );
  const tarifs = construirePageAvecEmplacements(
    json('pages/tarifs/page.json'),
    new Map([['presentation', texte('pages/tarifs/presentation.md')]]),
  );
  const reglages = lireReglagesDeclares(json('reglages/reglages.json'), texte('reglages/mention.md'));
  const formulaires = lireFormulairesDeclares([
    { id: 'devis-gateau', contenu: json('formulaires/devis-gateau/formulaire.json') },
  ]);
  const fiches = [IMAGE_TARTE, IMAGE_FACADE].map((id) => lireFicheMedia(json(`medias/${id}.json`)));
  const marque = (json('publication.json') as { publication?: unknown }).publication;

  expect(pages).toEqual([
    { slug: 'accueil', titre: 'Accueil' },
    { slug: 'tarifs', titre: 'Tarifs' },
  ]);
  expect(accueil).toEqual({
    titre: 'Accueil',
    emplacements: [
      {
        id: 'presentation',
        nature: 'texte-riche',
        rang: 0,
        nom: 'Présentation',
        contenu: "Bienvenue à l'atelier **Les Tilleuls** : des gâteaux faits maison, sur commande.\n",
      },
      {
        id: 'video-presentation',
        nature: 'lien-video',
        rang: 1,
        nom: "Vidéo d'accueil",
        lien: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
      { id: 'bouton-devis', nature: 'bouton-action', rang: 2, libelle: 'Demander un devis', destination: '/contact' },
      { id: 'image-hero', nature: 'image', rang: 3, mediaId: IMAGE_FACADE },
      { id: 'galerie-realisations', nature: 'galerie', rang: 4, mediaIds: [IMAGE_TARTE, IMAGE_FACADE] },
    ],
  });
  expect(tarifs).toEqual({
    titre: 'Tarifs',
    emplacements: [
      {
        id: 'presentation',
        nature: 'texte-riche',
        rang: 0,
        nom: 'Présentation',
        contenu: 'Nos gâteaux sont proposés à partir de **18 euros**.\n',
      },
    ],
  });
  expect(reglages).toEqual({
    coordonnees: [
      { id: 'telephone', nature: 'telephone', nom: "Téléphone de l'atelier", valeur: '01 98 76 54 32' },
      { id: 'courriel', nature: 'email', valeur: 'atelier@exemple.invalid' },
      { id: 'adresse', nature: 'adresse', nom: 'Adresse', valeur: '3 rue des Tilleuls, 75000 Paris' },
    ],
    reseaux: [{ nom: 'Instagram', lien: 'https://www.instagram.com/atelier-des-tilleuls' }],
    mention: 'Les informations saisies servent uniquement à répondre à votre demande.\n',
  });
  expect(formulaires).toEqual([
    {
      id: 'devis-gateau',
      nom: 'Devis gâteau',
      champs: [
        {
          id: 'parfum',
          nature: 'choix-unique',
          libelle: 'Parfum',
          obligatoire: true,
          avecPrix: true,
          options: [
            { id: 'o1', libelle: 'Vanille', prix: 850 },
            { id: 'o2', libelle: 'Chocolat', prix: 950 },
            { id: 'o3', libelle: 'Fraise', prix: 1000 },
          ],
        },
        {
          id: 'occasion',
          nature: 'choix-multiple',
          libelle: 'Occasion',
          obligatoire: false,
          avecPrix: false,
          options: [
            { id: 'anniversaire', libelle: 'Anniversaire' },
            { id: 'mariage', libelle: 'Mariage' },
          ],
        },
        { id: 'nom', nature: 'texte', libelle: 'Votre nom', obligatoire: false, avecPrix: false },
        { id: 'courriel', nature: 'email', libelle: 'Votre adresse e-mail', obligatoire: true, avecPrix: false },
        { id: 'message', nature: 'texte-long', libelle: 'Votre message', obligatoire: false, avecPrix: false },
      ],
    },
  ]);
  expect(fiches).toEqual([
    {
      id: IMAGE_TARTE,
      nomOrigine: 'tarte-aux-fraises.png',
      format: 'png',
      largeur: 1200,
      hauteur: 800,
      description: 'Tarte aux fraises décorée',
    },
    {
      id: IMAGE_FACADE,
      nomOrigine: 'facade-atelier.png',
      format: 'png',
      largeur: 1600,
      hauteur: 900,
      description: "La façade de l'atelier un matin d'hiver",
    },
  ]);
  expect(marque).toBe(MARQUE_DEPOT);
});

it(
  'SC-06g — les mises à niveau rejouées sur une base déjà à son niveau relisent le jeu à l’identique',
  async () => {
    await monterLaBase();
    const avant = await toutRelire();

    await appliquerMisesANiveau(misesANiveauSuivantes(), true);
    const apres = await toutRelire();

    expect(apres).toEqual(avant);
    expect(apres).toMatchObject({
      brouillons: BROUILLONS_ATTENDUS,
      publie: PUBLIE_ATTENDU,
      images: { pourDepot: IMAGES_ATTENDUES_POUR_DEPOT },
      adresse: 'proprietaire@exemple.invalid',
    });
  },
  DELAI_TEST_MS,
);

it(
  'SC-06g — chaque table de contenu de la base est garnie par le jeu : une table oubliée fait échouer',
  async () => {
    await monterLaBase();

    const tables = await env.DB.prepare(
      "select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '_cf_%' and name not like 'd1_%' order by name",
    ).all();
    const vides: string[] = [];
    for (const { name } of tables.results as { name: string }[]) {
      if (TABLES_DE_SERVICE.includes(name)) continue;
      const compte = await env.DB.prepare(`select count(*) as n from ${name}`).first<{ n: number }>();
      if (compte?.n === 0) vides.push(name);
    }

    expect(tables.results.length).toBeGreaterThan(TABLES_DE_SERVICE.length);
    expect(vides).toEqual([]);
  },
  DELAI_TEST_MS,
);
