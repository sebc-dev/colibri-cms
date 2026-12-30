#!/usr/bin/env node
/**
 * Outil de livraison — enveloppe mince (ADR-0034). La logique décidable vit
 * sous src/platform/instance/ ; ici, seuls les accès fichiers, reçus en
 * paramètre. Le geste `controler <dépôt>` ne fait aucune écriture.
 */
import { accessSync, constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync as lireSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EMAIL_FORME } from '../src/core/reglages/coordonnees.ts';
import { decouperLHistorique, jugerLeDepot, lireLeFluxDesAnciennesVersions } from '../src/platform/instance/controle.ts';
import { cheminPourUnMessage } from '../src/platform/instance/depot-du-client.ts';
import { DepotIllisible, depotNonLu, estUneAbsence, exigerUnDepot } from '../src/platform/instance/depot-illisible.ts';
import { preparerLeDepotDuClient } from '../src/platform/instance/preparation-du-depot.ts';
import { CommandeIntrouvable, creerLaBase, NOM_DU_WORKER, semerLaPremiereAdresse, signalerLesCommandesAbsentes } from '../src/platform/instance/plateforme-de-livraison.ts';
import { ENTREES_DECLAREES, composerLInventaire, jugerLesReponses, lireLInstanceAInventorier, observer, refusDEcriture, refusDeLEmplacement } from '../src/platform/instance/inventaire.ts';

/**
 * Geste `controler <dépôt>` : dit le jugement de `jugerLeDepot`, sans rien écrire. Une commande absente du poste, un dossier
 * qui n'est pas un dépôt lisible ou un `instance.json` qui ne se lit pas arrête le geste, qui le dit : le
 * dépôt n'est alors pas jugé.
 * @param {string} depot chemin du dépôt contrôlé
 * @param {Record<string, (...args: string[]) => unknown>} acces lectures du dépôt reçues en paramètre (`AccesDuControle`)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function controler(depot, acces, sortie, proscrits = []) {
  try {
    if (typeof acces.lire !== 'function') throw new TypeError('accès fichiers : « lire » manquant');
    const refus = await jugerLeDepot(depot, acces, proscrits);
    for (const r of refus) sortie?.error(`${r.champ} : ${r.motif}`);
    if (refus.length === 0) sortie?.log('Le fichier d’instance est prêt.');
    return { code: refus.length === 0 ? 0 : 1, refus };
  } catch (erreur) {
    if (!(erreur instanceof CommandeIntrouvable || erreur instanceof DepotIllisible)) throw erreur;
    sortie?.error(`${erreur.message} Rien n'a été écrit.`);
    return { code: 1, refus: [] };
  }
}

/**
 * Geste `base <dépôt>` : crée la base `colibri` dans le compte du fichier d'instance.
 * @param {string} depot
 * @param {{ lire: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces « lire » et « executer » (commande, args, env)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function base(depot, acces, sortie) {
  const { lire, executer } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function') {
    throw new TypeError('accès : « lire » et « executer » requis');
  }
  const r = await creerLaBase(depot, lire, executer);
  (r.code === 0 ? sortie?.log : sortie?.error)?.(r.message);
  return r;
}

/**
 * Geste `semer <dépôt> <adresse>` : inscrit la première adresse autorisée, une seule fois.
 * @param {string} depot
 * @param {string} adresse
 * @param {{ lire: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function semer(depot, adresse, acces, sortie) {
  const { lire, executer } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function') {
    throw new TypeError('accès : « lire » et « executer » requis');
  }
  const r = await semerLaPremiereAdresse(depot, adresse, lire, executer);
  (r.code === 0 ? sortie?.log : sortie?.error)?.(r.message);
  return r;
}

/**
 * Les cinq lectures de l'inventaire, dans l'ordre. wrangler et gh se lancent sans la clé (la composition de
 * l'environnement la retire toujours) : seules les lectures par `interroger` l'emploient.
 */
async function interrogerLaPlateforme({ compteCloudflare, depotDePublication }, { executer, interroger }) {
  const env = { CLOUDFLARE_ACCOUNT_ID: compteCloudflare };
  const secrets = await executer('wrangler', ['secret', 'list', '--format', 'json'], env);
  const bases = await executer('wrangler', ['d1', 'list', '--json'], env);
  const membres = await interroger(`/accounts/${compteCloudflare}/members`);
  const horaires = await interroger(`/accounts/${compteCloudflare}/workers/scripts/${NOM_DU_WORKER}/schedules`);
  const collaborateurs = await executer('gh', ['api', `repos/${depotDePublication}/collaborators`], {});
  return { secrets, bases, membres, collaborateurs, horaires };
}

/** Joue un accès au disque vers l'emplacement ; rend `null`, ou le message qui explique le refus du disque. Tout autre défaut lève. */
async function refusDuDisque(dossier, nomDuFichier, acceder) {
  try {
    await acceder();
    return null;
  } catch (erreur) {
    const refus = refusDEcriture(dossier, nomDuFichier, erreur);
    if (refus === null) throw erreur;
    return refus;
  }
}

/**
 * Geste `inventaire <dépôt> <adresse du client>` : relève les noms (jamais les valeurs) et écrit
 * un fichier daté. L'adresse est celle du client sur le compte de la plateforme : elle seule
 * permet de le reconnaître parmi les membres, que la plateforme rend par leur adresse.
 * @param {string} depot
 * @param {string} adresseDuClient
 * @param {{ lire?: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur, interroger?: (chemin: string) => Promise<{ code: number, stdout: string, stderr: string }>, ecrire?: (chemin: string, contenu: string) => Promise<void>, exigerLEcriture?: (dossier: string, nomDuFichier: string) => void, maintenant?: () => Date }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 * @param {string} [dossierDeSortie] dossier du fichier écrit (par `principal` : celui de `--sortie`, jugé hors de tout dépôt)
 */
export async function inventaire(depot, adresseDuClient, acces, sortie, dossierDeSortie = depot) {
  const { lire, executer, ecrire } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function' || typeof ecrire !== 'function') {
    throw new TypeError('accès : « lire », « executer » et « ecrire » requis');
  }
  const arreter = (message) => {
    sortie?.error(message);
    return { code: 1 };
  };
  const jour = (acces.maintenant?.() ?? new Date()).toISOString().slice(0, 10);
  const nomDuFichier = `inventaire-${jour}.md`;
  // Sans ce moyen, le refus n'est dit qu'au moment d'écrire.
  const refusConstate = await refusDuDisque(dossierDeSortie, nomDuFichier, () => acces.exigerLEcriture?.(dossierDeSortie, nomDuFichier));
  if (refusConstate !== null) return arreter(refusConstate);
  const clientDuCompte = String(adresseDuClient ?? '').trim();
  if (!EMAIL_FORME.test(clientDuCompte)) {
    return arreter("L'adresse du client n'est pas bien formée ; l'inventaire n'a pas été écrit.");
  }
  const instance = await lireLInstanceAInventorier(depot, lire);
  if (instance.suite === 'arreter') return arreter(instance.message);
  if (!globalThis.process.env.CLOUDFLARE_API_TOKEN) {
    return arreter("La clé d'accès CLOUDFLARE_API_TOKEN n'est pas fournie ; l'inventaire n'a pas été écrit.");
  }
  if (typeof acces.interroger !== 'function') throw new TypeError('accès : « interroger » requis');
  const releves = jugerLesReponses(await interrogerLaPlateforme(instance.faits, acces));
  if (releves.suite === 'arreter') return arreter(releves.message);
  const texte = composerLInventaire(ENTREES_DECLAREES, observer(instance.faits, clientDuCompte, releves.faits), jour);
  const chemin = `${dossierDeSortie}/${nomDuFichier}`;
  const refusDEcrire = await refusDuDisque(dossierDeSortie, nomDuFichier, () => ecrire(chemin, texte));
  if (refusDEcrire !== null) return arreter(refusDEcrire);
  sortie?.log(`Inventaire écrit : ${cheminPourUnMessage(dossierDeSortie)}/${nomDuFichier}`);
  return { code: 0, chemin };
}

/**
 * Geste `depot <dépôt> --version <étiquette> [--instance <fichier>]` : prépare, en local seulement
 * (rien n'est poussé), le clone du dépôt du client depuis une version du produit. Lancé depuis un
 * clone du produit (`produit`). Tout est composé dans des dossiers temporaires et vérifié AVANT
 * la première écriture dans le dépôt : un refus le laisse intact. Sur un dépôt déjà préparé,
 * le contenu du site et la branche des images ne sont pas touchés.
 * @param {string} cible clone local du dépôt du client
 * @param {{ version: string, instance?: string, pagesDeDepart?: string, produit?: string }} options
 *   `pagesDeDepart` : dossier de pages qui remplace `content/pages/` au premier remplissage (recette)
 * @param {{ executer: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function preparerLeDepot(cible, options, acces, sortie) {
  const { executer } = acces;
  if (typeof executer !== 'function') throw new TypeError('accès : « executer » requis');
  const fichiers = {
    lire: (chemin) => lireSync(chemin, 'utf8'),
    ecrire: (chemin, texte) => writeFileSync(chemin, texte),
    lister: (dossier) => readdirSync(dossier),
    existe: (chemin) => existsSync(chemin),
    creerUnDossier: (chemin) => mkdirSync(chemin),
    // « node:os » n'existe pas dans workerd, où les tests chargent ce module : il n'est chargé qu'ici.
    creerUnDossierTemporaire: async (prefixe) => mkdtempSync(join((await import('node:os')).tmpdir(), prefixe)),
    copier: (source, destination) => cpSync(source, destination, { recursive: true }),
    retirer: (chemin) => rmSync(chemin, { recursive: true, force: true }),
  };
  return preparerLeDepotDuClient(cible, { ...options, produit: resolve(options.produit ?? '.') }, { executer, fichiers }, sortie);
}

/** Lit `--version` et `--instance` du geste `depot` ; null (message écrit) si les arguments sont invalides. */
function lireLesOptionsDuDepot(argv, sortie) {
  const [, cible, ...reste] = argv;
  const valeur = (nom) => {
    const i = reste.indexOf(nom);
    const v = i === -1 ? undefined : reste[i + 1];
    return v === undefined || v.startsWith('--') ? undefined : v;
  };
  const version = valeur('--version');
  const instance = valeur('--instance');
  if (!cible || cible.startsWith('--') || !version || (reste.includes('--instance') && instance === undefined)) {
    sortie.error("usage : livraison.mjs depot <dépôt> --version <étiquette> [--instance <fichier>] (--instance attend un fichier ; il est facultatif sur un dépôt déjà préparé)");
    return null;
  }
  return { cible, version, instance };
}

/**
 * Lit `--proscrire a,b,…` du geste `controler` ; rend null (message écrit) si les arguments sont invalides.
 * @param {string[]} argv
 * @param {{ error: (m: string) => void }} sortie
 * @returns {string[] | null}
 */
function lireLesProscrits(argv, sortie) {
  const usage = 'usage : livraison.mjs controler <dépôt> [--proscrire a,b,…]';
  const [, depot, ...reste] = argv;
  if (depot.startsWith('--') || reste.some((j) => j.startsWith('--') && j !== '--proscrire')) {
    sortie.error(usage);
    return null;
  }
  const position = reste.indexOf('--proscrire');
  if (position === -1) return [];
  const valeur = reste[position + 1];
  const liste = valeur === undefined || valeur.startsWith('--') ? [] : valeur.split(',').map((p) => p.trim()).filter((p) => p !== '');
  if (liste.length === 0) {
    sortie.error('--proscrire attend une liste non vide : --proscrire a,b,…');
    return null;
  }
  return liste;
}

/** Geste `semer` en ligne de commande ; une adresse vide n'est pas une adresse absente : le geste la refuse. */
async function jouerLeSemis(argv, acces, sortie) {
  const [, depot, adresse] = argv;
  if (!depot || adresse === undefined) {
    sortie.error('usage : livraison.mjs semer <dépôt> <adresse>');
    return 2;
  }
  return (await semer(depot, adresse, acces, sortie)).code;
}

/** Lit le dépôt, l'adresse du client et `--sortie` du geste `inventaire` ; null (message écrit) si les arguments sont invalides. */
function lireLesOptionsDeLInventaire(argv, sortie) {
  const [, depot, adresse] = argv;
  const position = argv.indexOf('--sortie');
  const dossier = position === -1 ? undefined : argv[position + 1];
  if (!depot || adresse === undefined || !dossier || dossier.startsWith('--')) {
    sortie.error('usage : livraison.mjs inventaire <dépôt> <adresse du client> --sortie <dossier>');
    return null;
  }
  return { depot, adresse, dossier };
}

/**
 * Geste `inventaire` en ligne de commande. L'emplacement est jugé avant toute lecture vers la plateforme : une
 * seule question à git, le dossier passé en argument distinct (jamais interpolé dans une commande de shell). Si git ne
 * voit aucun dépôt, le disque du poste (ou `acces.disque`) dit s'il en porte la marque.
 */
async function jouerLInventaire(argv, acces, sortie) {
  const options = lireLesOptionsDeLInventaire(argv, sortie);
  if (options === null) return 2;
  const { depot, adresse, dossier } = options;
  if (typeof acces.executer !== 'function') throw new TypeError('accès : « executer » requis');
  const question = await acces.executer('git', ['-C', dossier, 'rev-parse', '--is-inside-work-tree'], { LC_ALL: 'C' });
  const refus = refusDeLEmplacement(dossier, question, acces.disque ?? DISQUE_DU_POSTE);
  if (refus !== null) {
    sortie.error(refus);
    return 1;
  }
  return (await inventaire(depot, adresse, acces, sortie, dossier)).code;
}

/**
 * Point d'entrée en ligne de commande : `controler <dépôt>`, `base <dépôt>`, `semer <dépôt> <adresse>`
 * ou `inventaire <dépôt> <adresse du client> --sortie <dossier>`.
 * @param {string[]} argv
 * @param {Record<string, (...args: string[]) => unknown>} acces accès fichiers reçus en paramètre (seul « lire » est utilisé)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} sortie
 */
export async function principal(argv, acces, sortie) {
  const [geste, depot] = argv;
  if (geste === 'semer') return jouerLeSemis(argv, acces, sortie);
  if (geste === 'inventaire') return jouerLInventaire(argv, acces, sortie);
  if (geste === 'depot') {
    const options = lireLesOptionsDuDepot(argv, sortie);
    if (options === null) return 2;
    return (await preparerLeDepot(options.cible, options, acces, sortie)).code;
  }
  if ((geste !== 'controler' && geste !== 'base') || !depot) {
    sortie.error('usage : livraison.mjs controler|base|semer|inventaire|depot <dépôt> [adresse | --proscrire a,b,…]');
    return 2;
  }
  if (geste === 'base') return (await base(depot, acces, sortie)).code;
  const proscrits = lireLesProscrits(argv, sortie);
  if (proscrits === null) return 2;
  return (await controler(depot, acces, sortie, proscrits)).code;
}

/** Le disque du poste ; `existe` ne suit pas les liens et lève quand il ne peut pas répondre. */
const DISQUE_DU_POSTE = {
  cheminReel: (chemin) => realpathSync(chemin),
  existe: (chemin) => {
    try {
      lstatSync(chemin);
      return true;
    } catch (erreur) {
      if (estUneAbsence(erreur)) return false;
      throw erreur;
    }
  },
};

/**
 * Lève l'erreur du disque si le dossier ne peut pas recevoir le fichier. Seuls les droits et la présence du fichier sont
 * lus, rien n'est écrit : un disque plein, par exemple, ne se voit qu'en écrivant.
 */
function exigerLEcriture(dossier, nomDuFichier) {
  accessSync(dossier, constants.W_OK | constants.X_OK);
  const present = statSync(join(dossier, nomDuFichier), { throwIfNoEntry: false });
  if (present === undefined) return;
  if (present.isDirectory()) throw Object.assign(new Error('un dossier porte ce nom'), { code: 'EISDIR' });
  accessSync(join(dossier, nomDuFichier), constants.W_OK);
}

/**
 * Écrit le fichier, lisible de son seul propriétaire, en entier ou pas du tout : le texte est d'abord écrit à côté, puis
 * mis en place d'un coup. Un échec ne laisse ni fichier partiel ni inventaire du même jour abîmé.
 */
export async function ecrireEnEntier(chemin, texte) {
  const provisoire = `${chemin}.${globalThis.process.pid}.provisoire`;
  try {
    await writeFile(provisoire, texte, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    await rename(provisoire, chemin);
  } catch (erreur) {
    // L'échec à dire est celui de l'écriture, pas celui de ce retrait.
    await rm(provisoire, { force: true }).catch(() => undefined);
    throw erreur;
  }
}

/**
 * Lectures du dépôt contrôlé par le geste `controler` : fichiers suivis, historique, anciennes versions.
 * Les deux lanceurs sont reçus en paramètre ; `executerEnFlux` rend les octets de la sortie en morceaux.
 * Une commande absente du poste lève `CommandeIntrouvable`, quelle que soit la lecture. Le disque n'est
 * interrogé que pour expliquer un dossier que git ne lit pas.
 */
export function lecturesDuDepot(executer, executerEnFlux, disque = DISQUE_DU_POSTE) {
  const lancer = signalerLesCommandesAbsentes(executer);
  const lancerLeFlux = signalerLesCommandesAbsentes(executerEnFlux);
  return {
    exigerUnDepot: (depot) => exigerUnDepot(depot, lancer, disque),
    lister: (depot) => listerLesVersionnes(depot, lancer, disque),
    historique: (depot) => lireLHistorique(depot, lancer),
    anciennesVersions: (depot) => lireLesAnciennesVersions(depot, lancer, lancerLeFlux),
  };
}

/** Fichiers versionnés du dépôt contrôlé (`git ls-files`), sans rien modifier. */
async function listerLesVersionnes(depot, executer, disque) {
  const r = await executer('git', ['-C', depot, 'ls-files', '-z'], {});
  if (r.code !== 0) {
    await exigerUnDepot(depot, executer, disque);
    throw depotNonLu(depot, r);
  }
  return r.stdout.split('\0').filter((c) => c !== '');
}

/**
 * Versions de tous les fichiers de toutes les branches : `git rev-list --all --objects` puis
 * `git cat-file --batch` en flux. Un contenu distinct n'est rendu qu'une fois, avec un chemin qui le porte ;
 * objets de remplacement ignorés ; aucune écriture. Tout échec lève.
 */
async function lireLesAnciennesVersions(depot, executer, executerEnFlux) {
  const env = { GIT_NO_REPLACE_OBJECTS: '1' };
  const liste = await executer('git', ['-C', depot, '--no-replace-objects', 'rev-list', '--all', '--objects'], env);
  if (liste.code !== 0) throw new Error('git rev-list a échoué dans le dépôt contrôlé');
  const chemins = new Map();
  for (const ligne of liste.stdout.split('\n')) {
    const espace = ligne.indexOf(' ');
    if (espace > 0 && !chemins.has(ligne.slice(0, espace))) chemins.set(ligne.slice(0, espace), ligne.slice(espace + 1));
  }
  if (chemins.size === 0) return [];
  const ordre = [...chemins.keys()];
  const objets = await executerEnFlux('git', ['-C', depot, '--no-replace-objects', 'cat-file', '--batch'], env, `${ordre.join('\n')}\n`);
  if (objets.code !== 0) throw new Error('git cat-file a échoué dans le dépôt contrôlé');
  const lu = lireLeFluxDesAnciennesVersions(objets.morceaux, ordre.map((sha) => chemins.get(sha)));
  if (lu.refus.length > 0) throw new Error('git cat-file a échoué dans le dépôt contrôlé');
  return lu.versions;
}

/**
 * Enregistrements de toutes les branches (`git log --all`), champs bruts : ni .mailmap ni objets de
 * remplacement. Un dépôt sans enregistrement rend une liste vide ; tout autre échec lève.
 */
async function lireLHistorique(depot, executer) {
  const env = { GIT_NO_REPLACE_OBJECTS: '1' };
  const vide = await executer('git', ['-C', depot, 'rev-parse', '--is-inside-work-tree'], env);
  if (vide.code !== 0) throw new Error('git rev-parse a échoué dans le dépôt contrôlé');
  const tetes = await executer('git', ['-C', depot, 'for-each-ref', '--count=1', '--format=%(refname)'], env);
  if (tetes.code !== 0) throw new Error('git for-each-ref a échoué dans le dépôt contrôlé');
  if (tetes.stdout.trim() === '') {
    const tete = await executer('git', ['-C', depot, 'rev-parse', '--verify', '-q', 'HEAD'], env);
    if (tete.code !== 0) return [];
  }
  const r = await executer('git', ['-C', depot, '--no-replace-objects', 'log', '--all', '--no-mailmap', '-z', '--format=%h%x00%an%x00%ae%x00%cn%x00%ce%x00%B'], env);
  if (r.code !== 0) throw new Error('git log a échoué dans le dépôt contrôlé');
  const lu = decouperLHistorique(r.stdout);
  if (lu.refus.length > 0) throw new Error('git log a produit une sortie incomplète dans le dépôt contrôlé');
  return lu.enregistrements;
}

/** Racine du clone du produit, déduite de l'emplacement de l'outil (`<racine>/scripts/livraison.mjs`). */
export function racineDuProduit(urlDuModule) {
  return dirname(dirname(fileURLToPath(urlDuModule)));
}

/** wrangler se lance par le binaire installé avec le produit ; les autres commandes restent cherchées dans le PATH. */
export function cheminDeLaCommande(commande, racine) {
  return commande === 'wrangler' ? join(racine, 'node_modules', '.bin', 'wrangler') : commande;
}

/** Une commande qui n'a pas pu être lancée : seule l'absence du binaire (ENOENT) la dit introuvable. */
export function sortieDUnEchecDeLancement(e, stdout) {
  return { code: 1, stdout, stderr: String(e?.message), introuvable: e?.code === 'ENOENT' };
}

/**
 * Environnement d'une commande lancée par l'outil : celui du poste, puis celui de l'appelant, sans les
 * valeurs `undefined`, puis sans la clé d'accès de la personne qui livre — aucune commande ne la reçoit.
 */
export function environnementDeLaCommande(poste, appelant) {
  const environnement = { ...poste, ...appelant };
  for (const [nom, valeur] of Object.entries(environnement)) if (valeur === undefined) delete environnement[nom];
  delete environnement.CLOUDFLARE_API_TOKEN;
  return environnement;
}

/** Exécute une commande avec l'environnement courant surchargé par `env`. */
async function lancerCommande(commande, args, env) {
  const { spawn } = await import('node:child_process');
  const aLancer = cheminDeLaCommande(commande, racineDuProduit(import.meta.url));
  return new Promise((resolve) => {
    const enfant = spawn(aLancer, args, { env: environnementDeLaCommande(globalThis.process.env, env) });
    let stdout = '';
    let stderr = '';
    enfant.stdout.on('data', (d) => (stdout += d));
    enfant.stderr.on('data', (d) => (stderr += d));
    enfant.on('error', (e) => resolve(sortieDUnEchecDeLancement(e, stdout)));
    enfant.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

/** Exécute une commande nourrie par `entree`, sa sortie gardée en octets (jamais décodée ici). */
export async function lancerEnFlux(commande, args, env, entree) {
  const { spawn } = await import('node:child_process');
  return new Promise((resolve) => {
    const enfant = spawn(commande, args, { env: environnementDeLaCommande(globalThis.process.env, env) });
    const morceaux = [];
    enfant.stdout.on('data', (morceau) => morceaux.push(new Uint8Array(morceau)));
    enfant.on('error', (e) => resolve({ ...sortieDUnEchecDeLancement(e, ''), morceaux }));
    enfant.on('close', (code) => resolve({ code: code ?? 1, stdout: '', stderr: '', morceaux }));
    enfant.stdin.on('error', () => undefined);
    enfant.stdin.end(entree);
  });
}

/** Lecture HTTP de l'API de la plateforme depuis ce processus : la clé n'est ni argument ni environnement d'une commande. */
export async function interroger(chemin) {
  try {
    const reponse = await globalThis.fetch(`https://api.cloudflare.com/client/v4${chemin}`, {
      headers: { Authorization: `Bearer ${globalThis.process.env.CLOUDFLARE_API_TOKEN ?? ''}` },
    });
    return { code: reponse.ok ? 0 : 1, stdout: await reponse.text(), stderr: reponse.ok ? '' : `HTTP ${reponse.status}` };
  } catch {
    return { code: 1, stdout: '', stderr: 'lecture impossible' };
  }
}

// `globalThis.*` : eslint.config.js ne déclare les globales Node que pour les `.ts`.
const lancement = globalThis.process.argv[1];
if (lancement && import.meta.url === pathToFileURL(lancement).href) {
  globalThis.process.exitCode = await principal(
    globalThis.process.argv.slice(2),
    { lire: (chemin, enc) => readFile(chemin, enc), ...lecturesDuDepot(lancerCommande, lancerEnFlux), executer: lancerCommande, interroger, ecrire: ecrireEnEntier, exigerLEcriture },
    globalThis.console,
  );
}
