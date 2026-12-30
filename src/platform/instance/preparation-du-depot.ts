/**
 * La préparation du dépôt du client, étape par étape (geste `depot` de
 * `scripts/livraison.mjs`, ADR-0034, ADR-0035, I9). Tout ce qui touche au
 * poste est reçu en paramètre : le lancement de commande et les accès aux
 * fichiers. Chaque étape rend « continuer, avec ces faits » ou « arrêter, avec
 * ce message » ; les jugements purs restent dans `depot-du-client.ts`.
 *
 * Tout est composé dans un dossier temporaire et vérifié avant la première
 * écriture dans le dépôt : un refus antérieur le laisse intact. Un arrêt entre
 * le premier retrait et l'enregistrement réussi remet le dépôt dans son état
 * d'avant. Rien n'est jamais poussé.
 */
import {
  IDENTITE_DE_LIVRAISON,
  choisirLesImages,
  decider,
  direLEtatDuDepot,
  identiteDeLaFiche,
  jugerLaTeteDeLOrigine,
  lireLeNomDeVersion,
  neutraliserPourUnMessage,
  raisonDUneCommande,
  raisonDUneErreur,
  specificationsDExclusion,
  type DecisionDeRemplissage,
  type EtatLaisse,
  type MenageAFinir,
} from './depot-du-client.ts';
import { raisonDuDisque } from './depot-illisible.ts';
import { lireLeFichierDInstance } from './fichier-d-instance.ts';
import {
  CommandeIntrouvable,
  signalerLesCommandesAbsentes,
  type Executeur,
  type SortieDeCommande,
} from './plateforme-de-livraison.ts';

/** Les accès aux fichiers du poste. Les chemins sont composés avec « / ». */
export interface FichiersDuPoste {
  readonly lire: (chemin: string) => string;
  readonly ecrire: (chemin: string, texte: string) => void;
  readonly lister: (dossier: string) => string[];
  readonly existe: (chemin: string) => boolean;
  readonly creerUnDossier: (chemin: string) => void;
  readonly creerUnDossierTemporaire: (prefixe: string) => string | Promise<string>;
  /** Copie un fichier, ou un dossier avec tout ce qu'il contient. */
  readonly copier: (source: string, destination: string) => void;
  /** Retire un fichier ou un dossier ; un chemin absent n'est pas une erreur. */
  readonly retirer: (chemin: string) => void;
}

export interface AccesDeLaPreparation {
  readonly executer: Executeur;
  readonly fichiers: FichiersDuPoste;
}

export interface SortieDeLaPreparation {
  readonly log: (message: string) => void;
  readonly error: (message: string) => void;
}

export interface OptionsDeLaPreparation {
  readonly version: string;
  readonly instance?: string;
  /** Dossier de pages qui remplace `content/pages/` au premier remplissage (recette). */
  readonly pagesDeDepart?: string;
  /** Chemin, déjà résolu, du clone du produit. */
  readonly produit: string;
}

interface Arret {
  readonly suite: 'arreter';
  readonly message: string;
}
type Etape<Faits> = { readonly suite: 'continuer'; readonly faits: Faits } | Arret;

function continuer<Faits>(faits: Faits): Etape<Faits> {
  return { suite: 'continuer', faits };
}

function arreter(message: string): Arret {
  return { suite: 'arreter', message };
}

/** Ce que toutes les étapes partagent : la demande et les moyens, jamais les faits d'une autre étape. */
interface Poste {
  readonly cible: string;
  readonly options: OptionsDeLaPreparation;
  readonly executer: Executeur;
  readonly fichiers: FichiersDuPoste;
  readonly dire: (message: string) => void;
}

/** Joue des étapes d'avant l'écriture ; une commande absente ou un refus du disque devient leur arrêt. */
async function arreterSansRienEcrire<Faits>(etapes: () => Promise<Etape<Faits>>): Promise<Etape<Faits>> {
  try {
    return await etapes();
  } catch (erreur) {
    const intact = direLEtatDuDepot({ etat: 'non-modifie' });
    if (erreur instanceof CommandeIntrouvable) return arreter(`${erreur.message} ${intact}`);
    const raison = raisonDuDisque(erreur, new Map());
    if (raison === null) throw erreur;
    return arreter(`Le disque a refusé un accès pendant la préparation, faite à l'écart dans un dossier temporaire (${raison}). ${intact}`);
  }
}

function joindre(dossier: string, nom: string): string {
  return dossier.endsWith('/') ? `${dossier}${nom}` : `${dossier}/${nom}`;
}

async function git(poste: Poste, dossier: string, args: string[]): Promise<SortieDeCommande> {
  return poste.executer('git', ['-C', dossier, ...args], {});
}

async function succes(poste: Poste, dossier: string, args: string[]): Promise<boolean> {
  return (await git(poste, dossier, args)).code === 0;
}

function texteDeLErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.message : String(erreur);
}

/** Le texte d'un fichier d'instance, retenu seulement si la construction sait le lire. */
function jugerLeFichierDInstance(texte: string): Etape<{ texteInstance: string }> {
  try {
    lireLeFichierDInstance(texte);
  } catch (erreur) {
    return arreter(`${texteDeLErreur(erreur)} ${direLEtatDuDepot({ etat: 'non-modifie' })}`);
  }
  return continuer({ texteInstance: texte });
}

/** 1. Le fichier d'instance désigné, avant toute autre chose ; `null` quand aucun n'est désigné. */
function lireLeFichierDesigne(poste: Poste): Etape<{ texteInstance: string | null }> {
  const { instance } = poste.options;
  if (instance === undefined) return continuer({ texteInstance: null });
  let texte: string;
  try {
    texte = poste.fichiers.lire(instance);
  } catch {
    return arreter(`${instance} : le fichier d'instance est illisible ; le dépôt n'a pas été modifié.`);
  }
  return jugerLeFichierDInstance(texte);
}

/** La branche des images existe-t-elle déjà, en local ou sur l'origine ? */
async function chercherLaBrancheDesImages(poste: Poste): Promise<Etape<{ posee: boolean }>> {
  const { cible } = poste;
  const connue =
    (await succes(poste, cible, ['rev-parse', '--verify', '--quiet', 'refs/heads/media'])) ||
    (await succes(poste, cible, ['rev-parse', '--verify', '--quiet', 'refs/remotes/origin/media']));
  if (connue) return continuer({ posee: true });
  if (!(await succes(poste, cible, ['remote', 'get-url', 'origin']))) return continuer({ posee: false });
  const distante = await git(poste, cible, ['ls-remote', '--exit-code', '--heads', 'origin', 'media']);
  if (distante.code === 0) return continuer({ posee: true });
  if (distante.code !== 2) {
    return arreter(`La branche des images n'a pas pu être cherchée sur l'origine : ${distante.stderr.trim()} ; le dépôt n'a pas été modifié.`);
  }
  return continuer({ posee: false });
}

/** Le dépôt du client ne doit porter aucune modification ; un état illisible n'est pas pris pour un constat. */
async function verifierQueRienNEstEnAttente(poste: Poste): Promise<Etape<null>> {
  const { cible } = poste;
  const etat = await git(poste, cible, ['status', '--porcelain', '--ignored=no']);
  if (etat.code !== 0) {
    const cause = neutraliserPourUnMessage((etat.stderr.split('\n')[0] ?? '').trim());
    const detail = cause === '' ? '' : ` (${cause})`;
    return arreter(`${cible} : l'état du dépôt n'a pas pu être lu${detail} ; le dépôt n'a pas été modifié.`);
  }
  if (etat.stdout.trim() !== '') {
    const chemins = etat.stdout.split('\n').filter(Boolean).map((l) => l.slice(3)).join(', ');
    return arreter(`${cible} porte des modifications non enregistrées : ${chemins} ; le dépôt n'a pas été modifié.`);
  }
  return continuer(null);
}

/** 2. La version désignée et l'état du dépôt du client. */
async function examinerLeDepot(poste: Poste): Promise<Etape<{ aDejaUnCommit: boolean; decision: DecisionDeRemplissage }>> {
  const { cible, options, fichiers } = poste;
  if (!(await succes(poste, options.produit, ['rev-parse', '--verify', '--quiet', `${options.version}^{commit}`]))) {
    return arreter(`La version « ${options.version} » est introuvable dans le produit ; le dépôt n'a pas été modifié.`);
  }
  if (!fichiers.existe(joindre(cible, '.git')) || !(await succes(poste, cible, ['rev-parse', '--git-dir']))) {
    return arreter(`${cible} n'est pas un clone git ; le dépôt n'a pas été modifié.`);
  }
  const enAttente = await verifierQueRienNEstEnAttente(poste);
  if (enAttente.suite === 'arreter') return enAttente;
  const aDejaUnCommit = await succes(poste, cible, ['rev-parse', '--verify', '--quiet', 'HEAD']);
  const branche = await chercherLaBrancheDesImages(poste);
  if (branche.suite === 'arreter') return branche;
  return continuer({ aDejaUnCommit, decision: decider({ aDejaUnCommit, brancheDesImagesPosee: branche.faits.posee }) });
}

/** 2bis. Sans fichier désigné : celui que le dépôt enregistre (HEAD:instance.json), relu comme la construction. */
async function retenirLeFichierDInstance(
  poste: Poste,
  designe: string | null,
  aDejaUnCommit: boolean,
): Promise<Etape<{ texteInstance: string }>> {
  if (designe !== null) return continuer({ texteInstance: designe });
  if (!aDejaUnCommit) {
    return arreter("Aucun fichier d'instance n'est désigné et le dépôt est vide : désignez le fichier d'instance avec --instance ; le dépôt n'a pas été modifié.");
  }
  const enregistre = await git(poste, poste.cible, ['show', 'HEAD:instance.json']);
  if (enregistre.code !== 0) {
    return arreter("Aucun fichier d'instance n'est désigné et le dépôt n'en porte pas : désignez le fichier d'instance avec --instance ; le dépôt n'a pas été modifié.");
  }
  return jugerLeFichierDInstance(enregistre.stdout);
}

/**
 * 2quater. Un dépôt déjà préparé qui a une origine : le clone doit porter la tête de main de l'origine, en tête ou
 * parmi ses ancêtres (un clone en avance est accepté) ; tout autre code de git que 0 vaut « pas à jour ».
 * L'interrogation ne reçoit pas la clé d'accès (voir `acces.executer`) ; l'outil ne pousse jamais.
 */
async function verifierQueLeCloneEstAJour(poste: Poste, aDejaUnCommit: boolean): Promise<Etape<null>> {
  const { cible } = poste;
  if (!aDejaUnCommit || !(await succes(poste, cible, ['remote', 'get-url', 'origin']))) return continuer(null);
  const tete = await git(poste, cible, ['rev-parse', 'HEAD']);
  const distante = await git(poste, cible, ['ls-remote', '--heads', 'origin', 'main']);
  const jugement = distante.code === 0 ? jugerLaTeteDeLOrigine(distante.stdout, tete.stdout.trim()) : null;
  if (jugement === null) {
    return arreter(`Le dépôt du client n'a pas pu être interrogé (${neutraliserPourUnMessage(distante.stderr.trim())}) : le clone n'est pas tenu pour à jour ; le dépôt n'a pas été modifié.`);
  }
  if (jugement.etat === 'en-retard' && !(await succes(poste, cible, ['merge-base', '--is-ancestor', jugement.enregistrement, 'HEAD']))) {
    return arreter("Le clone n'est pas à jour : il ne porte pas le même dernier enregistrement que le dépôt du client ; le dépôt n'a pas été modifié.");
  }
  return continuer(null);
}

/** 2ter. La version en place (HEAD:VERSION) doit être une ascendante de la version désignée ; avant toute écriture. */
async function verifierLaSuiteDesVersions(poste: Poste, aDejaUnCommit: boolean): Promise<Etape<{ avertissement: string | null }>> {
  const { cible, options } = poste;
  if (!aDejaUnCommit) return continuer({ avertissement: null });
  const enPlaceBrut = await git(poste, cible, ['show', 'HEAD:VERSION']);
  if (enPlaceBrut.code !== 0) {
    return continuer({ avertissement: "La version en place n'était pas connue : le dépôt ne portait aucun nom de version." });
  }
  const enPlace = lireLeNomDeVersion(enPlaceBrut.stdout);
  if (enPlace === null) {
    return arreter(`Le nom de version que le dépôt porte (« ${neutraliserPourUnMessage(enPlaceBrut.stdout.trim())} ») n'a pas la forme d'une étiquette ; le dépôt n'a pas été modifié.`);
  }
  if (enPlace === options.version) return continuer({ avertissement: null });
  const connue = await git(poste, options.produit, ['rev-parse', '--verify', '--quiet', `${enPlace}^{commit}`]);
  if (connue.code !== 0) {
    return arreter(`La version « ${enPlace} » que le dépôt porte est inconnue du produit ; le dépôt n'a pas été modifié.`);
  }
  const designee = await git(poste, options.produit, ['rev-parse', '--verify', '--quiet', `${options.version}^{commit}`]);
  const suite = await git(poste, options.produit, ['merge-base', '--is-ancestor', connue.stdout.trim(), designee.stdout.trim()]);
  if (suite.code !== 0) {
    return arreter(`La version « ${options.version} » n'est pas une suite de la version « ${enPlace} » que le dépôt porte ; le dépôt n'a pas été modifié.`);
  }
  return continuer({ avertissement: null });
}

/**
 * Joue un script du `sh` du poste qui extrait avec `tar` ; son échec arrête sur la phrase de
 * `refus`, qui reçoit la raison à y placer (vide quand le script n'a rien dit). Le code 127 ne dit pas
 * quelle commande manque : il fait seulement poser la question à `tar`, et c'est le lanceur qui constate son absence.
 */
async function jouerUnScriptAvecTar(
  poste: Poste,
  script: string,
  args: string[],
  refus: (detail: string) => string,
): Promise<Etape<null>> {
  const sortie = await poste.executer('sh', ['-c', script, 'sh', ...args], {});
  if (sortie.code === 0) return continuer(null);
  if (sortie.code === 127) await poste.executer('tar', ['--version'], {});
  const raison = raisonDUneErreur(sortie.stderr);
  return arreter(refus(raison === '' ? '' : ` (${raison})`));
}

/** 3. La version, extraite à l'écart, sans les exclusions. */
async function extraireLaVersion(poste: Poste, temporaire: string): Promise<Etape<{ arbre: string }>> {
  const { options, fichiers } = poste;
  const arbre = joindre(temporaire, 'arbre');
  fichiers.creerUnDossier(arbre);
  const extraction = await jouerUnScriptAvecTar(
    poste,
    'p="$1"; v="$2"; d="$3"; shift 3; git -C "$p" archive --format=tar -o "$d.tar" "$v" -- . "$@" && tar -x -f "$d.tar" -C "$d"',
    [options.produit, options.version, arbre, ...specificationsDExclusion()],
    (detail) => `L'extraction de la version « ${options.version} » a échoué${detail} ; le dépôt n'a pas été modifié.`,
  );
  if (extraction.suite === 'arreter') return extraction;
  return continuer({ arbre });
}

/** 4. Le contenu (de départ sur un dépôt vide, sinon celui du dépôt, tel quel) et les fichiers posés à la racine. */
async function composerLeContenu(
  poste: Poste,
  arbre: string,
  contenu: DecisionDeRemplissage['contenu'],
  texteInstance: string,
): Promise<Etape<null>> {
  const { cible, options, fichiers } = poste;
  if (contenu === 'garder') {
    fichiers.retirer(joindre(arbre, 'content'));
    const reprise = await jouerUnScriptAvecTar(
      poste,
      'git -C "$1" archive --format=tar -o "$2.reprise.tar" HEAD content && tar -x -f "$2.reprise.tar" -C "$2"',
      [cible, arbre],
      (detail) => `Le contenu du dépôt n’a pas pu être repris${detail} ; le dépôt n’a pas été modifié.`,
    );
    if (reprise.suite === 'arreter') return reprise;
  } else if (options.pagesDeDepart) {
    fichiers.retirer(joindre(arbre, 'content/pages'));
    fichiers.copier(options.pagesDeDepart, joindre(arbre, 'content/pages'));
  }
  fichiers.ecrire(joindre(arbre, 'instance.json'), texteInstance);
  fichiers.ecrire(joindre(arbre, 'VERSION'), `${options.version}\n`);
  // La procédure de reconstruction, lue dans la version désignée, posée à la racine comme VERSION ; absente de la
  // version, rien n'est posé (l'arbre étant recomposé, un fichier déjà porté par le dépôt est retiré).
  const procedure = await git(poste, options.produit, ['show', `${options.version}:docs/RECONSTRUIRE.md`]);
  if (procedure.code === 0) fichiers.ecrire(joindre(arbre, 'RECONSTRUIRE.md'), procedure.stdout);
  return continuer(null);
}

/** Les identités d'images que les fiches du contenu composé désignent. */
function lireLesIdentitesDesignees(fichiers: FichiersDuPoste, arbre: string): string[] {
  const dossierDesFiches = joindre(arbre, 'content/medias');
  if (!fichiers.existe(dossierDesFiches)) return [];
  return fichiers
    .lister(dossierDesFiches)
    .filter((nom) => nom.endsWith('.json'))
    .map((nom) => identiteDeLaFiche(fichiers.lire(joindre(dossierDesFiches, nom))))
    .filter((id) => id !== null);
}

/** La branche des images du produit d'où reprendre les octets ; `null` s'il n'en a pas. */
async function trouverLaSourceDesImages(poste: Poste): Promise<string | null> {
  for (const reference of ['refs/remotes/origin/media', 'refs/heads/media']) {
    if (await succes(poste, poste.options.produit, ['rev-parse', '--verify', '--quiet', reference])) return reference;
  }
  return null;
}

/** Reprend de la source, dans `octets`, les images désignées ; arrête si l'une d'elles n'y est pas. */
async function reprendreLesOctets(poste: Poste, temporaire: string, identites: string[]): Promise<Etape<{ images: string }>> {
  const { produit } = poste.options;
  const source = await trouverLaSourceDesImages(poste);
  if (source === null && identites.length > 0) {
    return arreter('Aucune branche media dans le produit pour reprendre les images de départ ; le dépôt n’a pas été modifié.');
  }
  let retenues: string[] = [];
  if (source !== null) {
    const liste = await git(poste, produit, ['ls-tree', '-r', '--name-only', source, '--', 'medias/']);
    if (liste.code !== 0) return arreter("La liste des images de la source n'a pas pu être lue ; le dépôt n'a pas été modifié.");
    const choix = choisirLesImages(identites, liste.stdout.split('\n').filter(Boolean));
    if (choix.manquantes.length > 0) {
      return arreter(`Images de départ introuvables dans le produit : ${choix.manquantes.join(', ')} ; le dépôt n'a pas été modifié.`);
    }
    retenues = choix.retenues;
  }
  const octets = joindre(temporaire, 'octets');
  poste.fichiers.creerUnDossier(octets);
  if (source !== null && retenues.length > 0) {
    const tire = await jouerUnScriptAvecTar(
      poste,
      'p="$1"; r="$2"; d="$3"; shift 3; git -C "$p" archive --format=tar -o "$d.tar" "$r" -- "$@" && tar -x -f "$d.tar" -C "$d"',
      [produit, source, octets, ...retenues],
      (detail) => `Les images de départ n’ont pas pu être reprises${detail} ; le dépôt n’a pas été modifié.`,
    );
    if (tire.suite === 'arreter') return tire;
  }
  return continuer({ images: octets });
}

/** 5. Les images que le contenu de départ désigne, vérifiées avant d'écrire ; `null` si la branche est laissée. */
async function preparerLesImages(
  poste: Poste,
  temporaire: string,
  arbre: string,
  images: DecisionDeRemplissage['images'],
): Promise<Etape<{ images: string | null }>> {
  if (images !== 'amorcer') return continuer({ images: null });
  return reprendreLesOctets(poste, temporaire, lireLesIdentitesDesignees(poste.fichiers, arbre));
}

/** Enregistre sous l'identité neutre. */
async function enregistrer(poste: Poste, dossier: string, message: string, ...en: string[]): Promise<SortieDeCommande> {
  // L'identité neutre l'emporte sur le poste, le clone et l'environnement déjà posé.
  // La signature rattacherait l'enregistrement à l'intégrateur : elle est refusée (--no-gpg-sign).
  const identite = {
    GIT_AUTHOR_NAME: IDENTITE_DE_LIVRAISON.nom,
    GIT_AUTHOR_EMAIL: IDENTITE_DE_LIVRAISON.adresse,
    GIT_COMMITTER_NAME: IDENTITE_DE_LIVRAISON.nom,
    GIT_COMMITTER_EMAIL: IDENTITE_DE_LIVRAISON.adresse,
  };
  return poste.executer('git', ['-C', dossier, 'commit', '--no-gpg-sign', '--quiet', ...en, '-m', message], identite);
}

/** Joue un geste sur le disque ; son exception devient un arrêt qui nomme l'étape. */
function tenter(etape: string, geste: () => void): Etape<null> {
  try {
    geste();
  } catch (erreur) {
    return arreter(`${etape} a échoué : ${neutraliserPourUnMessage(texteDeLErreur(erreur))}`);
  }
  return continuer(null);
}

/** Retire les anciennes entrées du dépôt, puis y copie l'arbre composé. */
function remplacerLesFichiers(poste: Poste, arbre: string, anciennes: string[]): Etape<null> {
  const { cible, fichiers } = poste;
  const retrait = tenter(`Le retrait des anciens fichiers de ${cible}`, () => {
    for (const entree of anciennes) fichiers.retirer(joindre(cible, entree));
  });
  if (retrait.suite === 'arreter') return retrait;
  return tenter(`La copie des fichiers préparés dans ${cible}`, () => {
    for (const entree of fichiers.lister(arbre)) fichiers.copier(joindre(arbre, entree), joindre(cible, entree));
  });
}

/** Enregistre les fichiers écrits ; `enregistre` est faux quand il n'y avait rien à enregistrer. */
async function enregistrerLesFichiers(
  poste: Poste,
  contenu: DecisionDeRemplissage['contenu'],
): Promise<Etape<{ enregistre: boolean }>> {
  const { cible, options } = poste;
  const ajout = await git(poste, cible, ['add', '--all']);
  if (ajout.code !== 0) return arreter(`git add a échoué dans ${cible} : ${ajout.stderr.trim()}`);
  if (await succes(poste, cible, ['diff', '--cached', '--quiet'])) return continuer({ enregistre: false });
  const fait = await enregistrer(poste, cible, `livraison : ColibriCMS ${options.version}, ${contenu === 'depart' ? 'contenu de départ' : 'contenu du site gardé'}`);
  if (fait.code !== 0) return arreter(`git commit a échoué dans ${cible} : ${fait.stderr.trim()}`);
  return continuer({ enregistre: true });
}

/** Tout ce qui se joue entre le premier retrait et l'enregistrement réussi ; aucune exception n'en sort. */
async function remplacerEtEnregistrer(
  poste: Poste,
  arbre: string,
  contenu: DecisionDeRemplissage['contenu'],
  anciennes: string[],
): Promise<Etape<{ enregistre: boolean }>> {
  try {
    const remplace = remplacerLesFichiers(poste, arbre, anciennes);
    if (remplace.suite === 'arreter') return remplace;
    return await enregistrerLesFichiers(poste, contenu);
  } catch (erreur) {
    // L'écriture a commencé : « Rien n'a été écrit. » serait faux ici.
    if (erreur instanceof CommandeIntrouvable) {
      return arreter(`L'enregistrement des fichiers écrits a échoué : la commande « ${erreur.commande} » est introuvable sur ce poste`);
    }
    return arreter(texteDeLErreur(erreur));
  }
}

/** L'issue d'une remise en état : faite, ou arrêtée pour cette raison (vide quand rien ne l'a dite). */
type Remise = { readonly remis: true } | { readonly remis: false; readonly raison: string };

/** Joue les commandes git de la remise en état ; la première qui échoue l'arrête, et c'est sa raison qui est dite. */
async function jouerLesCommandesDeRemise(poste: Poste, commandes: string[][]): Promise<Remise> {
  for (const args of commandes) {
    const sortie = await git(poste, poste.cible, args);
    if (sortie.code !== 0) return { remis: false, raison: raisonDUneCommande('git', sortie) };
  }
  return { remis: true };
}

/** Sur un dépôt déjà préparé : le dernier enregistrement est repris. Les fichiers ignorés par git sont laissés. */
async function reprendreLeDernierEnregistrement(poste: Poste): Promise<Remise> {
  return jouerLesCommandesDeRemise(poste, [['reset', '--hard', 'HEAD'], ['clean', '-fd']]);
}

/** Sur un dépôt sans enregistrement : chaque entrée hors `.git` est retirée et l'index vidé. */
async function viderLeDepot(poste: Poste): Promise<Remise> {
  const { cible, fichiers } = poste;
  for (const entree of fichiers.lister(cible)) if (entree !== '.git') fichiers.retirer(joindre(cible, entree));
  return jouerLesCommandesDeRemise(poste, [['read-tree', '--empty']]);
}

/** Remet le dépôt dans son état d'avant l'écriture, et rend ce qu'il en reste ; un refus du disque devient une raison. */
async function remettreLeDepot(poste: Poste, aDejaUnCommit: boolean): Promise<EtatLaisse> {
  const resteModifie = (raison: string): EtatLaisse => ({ etat: 'reste-modifie', cible: poste.cible, aDejaUnCommit, raison });
  try {
    const remise = await (aDejaUnCommit ? reprendreLeDernierEnregistrement(poste) : viderLeDepot(poste));
    return remise.remis ? { etat: 'remis' } : resteModifie(remise.raison);
  } catch (erreur) {
    return resteModifie(raisonDUneErreur(texteDeLErreur(erreur)));
  }
}

/** La cause d'un arrêt, puis l'état dans lequel il laisse le dépôt. */
function composerLArret(cause: string, laisse: EtatLaisse): Arret {
  return arreter(`${cause.replace(/\.$/, '')}. ${direLEtatDuDepot(laisse)}`);
}

/** 6. Écriture : tout est prêt, le dépôt reçoit l'arbre composé ; un arrêt le remet dans son état d'avant. */
async function ecrireDansLeDepot(poste: Poste, arbre: string, contenu: DecisionDeRemplissage['contenu']): Promise<Etape<null>> {
  const { cible, options, fichiers, dire } = poste;
  let anciennes: string[] = [];
  const lues = tenter(`La lecture des fichiers de ${cible}`, () => {
    anciennes = fichiers.lister(cible).filter((entree) => entree !== '.git');
  });
  if (lues.suite === 'arreter') return composerLArret(lues.message, { etat: 'non-modifie' });
  const surveille: Poste = { ...poste, executer: signalerLesCommandesAbsentes(poste.executer) };
  const ecrit = await remplacerEtEnregistrer(surveille, arbre, contenu, anciennes);
  if (ecrit.suite === 'arreter') {
    // Le contenu n'est gardé que sur un dépôt qui porte déjà un enregistrement (voir `decider`).
    return composerLArret(ecrit.message, await remettreLeDepot(poste, contenu === 'garder'));
  }
  dire(
    ecrit.faits.enregistre
      ? `${cible} : ColibriCMS ${options.version}, fichier d'instance posé.`
      : `${cible} est déjà préparé depuis ${options.version} : rien à enregistrer.`,
  );
  return continuer(null);
}

/** Crée la branche des images dans son arbre de travail, y copie les images, les ajoute et les enregistre. */
async function poserLesImages(poste: Poste, arbreDesImages: string, images: string): Promise<Etape<null>> {
  const { cible, fichiers } = poste;
  const ajoutee = await git(poste, cible, ['worktree', 'add', '--quiet', '--orphan', '-b', 'media', arbreDesImages]);
  if (ajoutee.code !== 0) return arreter(`La branche des images n'a pas pu être créée : ${ajoutee.stderr.trim()}`);
  const avecImages = fichiers.existe(joindre(images, 'medias'));
  const copie = tenter('La copie des images de départ dans la branche des images', () => {
    if (avecImages) fichiers.copier(joindre(images, 'medias'), joindre(arbreDesImages, 'medias'));
  });
  if (copie.suite === 'arreter') return copie;
  const ajout = await git(poste, arbreDesImages, ['add', '--all']);
  if (ajout.code !== 0) return arreter(`Les images de départ n'ont pas pu être ajoutées à la branche des images : ${ajout.stderr.trim()}`);
  const posee = await enregistrer(poste, arbreDesImages, 'livraison : images de départ', ...(avecImages ? [] : ['--allow-empty']));
  if (posee.code !== 0) return arreter(`git commit a échoué sur la branche des images : ${posee.stderr.trim()}`);
  return continuer(null);
}

/**
 * Retire l'arbre de travail des images et rend ce qui en reste, `undefined` quand il n'en reste rien. Un code non nul
 * ne prouve pas qu'il en reste : la liste de git tranche, et une liste illisible compte comme un reste.
 */
async function retirerLArbreDesImages(poste: Poste, arbreDesImages: string): Promise<MenageAFinir['arbre']> {
  const retrait = await git(poste, poste.cible, ['worktree', 'remove', '--force', arbreDesImages]);
  if (retrait.code === 0) return undefined;
  const liste = await git(poste, poste.cible, ['worktree', 'list', '--porcelain']);
  // Seuls le dossier temporaire (nom unique) et le dossier des images sont comparés : git peut résoudre un lien
  // symbolique placé avant le dossier temporaire.
  const fin = `/${arbreDesImages.split('/').slice(-2).join('/')}`;
  const chemin =
    liste.code === 0
      ? liste.stdout
          .split('\n')
          .filter((ligne) => ligne.startsWith('worktree '))
          .map((ligne) => ligne.slice('worktree '.length))
          .find((connu) => connu.endsWith(fin))
      : arbreDesImages;
  return chemin === undefined ? undefined : { chemin, raison: raisonDUneCommande('git', retrait), verifie: liste.code === 0 };
}

/** Retire la branche des images et rend ce qui en reste ; elle n'est tenue pour absente qu'au seul code 1 de git. */
async function retirerLaBrancheDesImages(poste: Poste): Promise<MenageAFinir['branche']> {
  const retrait = await git(poste, poste.cible, ['branch', '-D', 'media']);
  if (retrait.code === 0) return undefined;
  const lue = await git(poste, poste.cible, ['rev-parse', '--verify', '--quiet', 'refs/heads/media']);
  if (lue.code === 1 && lue.introuvable !== true) return undefined;
  return { raison: raisonDUneCommande('git', retrait), verifie: lue.code === 0 };
}

/** Retire ce qu'une amorce arrêtée a commencé, et rend l'état dans lequel elle laisse le dépôt. */
async function faireLeMenageDeLAmorce(poste: Poste, arbreDesImages: string): Promise<EtatLaisse> {
  const arbre = await retirerLArbreDesImages(poste, arbreDesImages);
  const branche = await retirerLaBrancheDesImages(poste);
  if (arbre === undefined && branche === undefined) return { etat: 'principal-pose' };
  return { etat: 'menage-a-finir', cible: poste.cible, arbre, branche };
}

/**
 * 7. La branche des images, amorcée une seule fois. L'enregistrement principal est déjà posé : un arrêt le dit et
 * ne promet le rejeu que si rien ne reste de l'amorce.
 */
async function amorcerLaBrancheDesImages(poste: Poste, temporaire: string, images: string | null): Promise<Etape<null>> {
  if (images === null) return continuer(null);
  const { cible, dire } = poste;
  const arbreDesImages = joindre(temporaire, 'branche-media');
  const posees = await poserLesImages(poste, arbreDesImages, images);
  if (posees.suite === 'arreter') {
    return composerLArret(posees.message, await faireLeMenageDeLAmorce(poste, arbreDesImages));
  }
  await git(poste, cible, ['worktree', 'remove', '--force', arbreDesImages]);
  dire('Branche des images posée avec les images du contenu de départ.');
  return continuer(null);
}

interface Verifications {
  readonly texteInstance: string;
  readonly decision: DecisionDeRemplissage;
  readonly avertissement: string | null;
}

/** Ce que la composition a préparé dans le dossier temporaire. */
interface Composition {
  readonly arbre: string;
  readonly images: string | null;
}

/** Les étapes 1 à 2ter : tout ce qui se juge sans rien composer. */
async function verifierLaDemande(poste: Poste): Promise<Etape<Verifications>> {
  const designe = lireLeFichierDesigne(poste);
  if (designe.suite === 'arreter') return designe;
  const depot = await examinerLeDepot(poste);
  if (depot.suite === 'arreter') return depot;
  const { aDejaUnCommit, decision } = depot.faits;
  const instance = await retenirLeFichierDInstance(poste, designe.faits.texteInstance, aDejaUnCommit);
  if (instance.suite === 'arreter') return instance;
  const aJour = await verifierQueLeCloneEstAJour(poste, aDejaUnCommit);
  if (aJour.suite === 'arreter') return aJour;
  const versions = await verifierLaSuiteDesVersions(poste, aDejaUnCommit);
  if (versions.suite === 'arreter') return versions;
  return continuer({ texteInstance: instance.faits.texteInstance, decision, avertissement: versions.faits.avertissement });
}

/** Les étapes 3 à 5 : composer dans le dossier temporaire, sans rien écrire dans le dépôt. */
async function composer(poste: Poste, temporaire: string, verifie: Verifications): Promise<Etape<Composition>> {
  const { texteInstance, decision, avertissement } = verifie;
  const version = await extraireLaVersion(poste, temporaire);
  if (version.suite === 'arreter') return version;
  const { arbre } = version.faits;
  const contenu = await composerLeContenu(poste, arbre, decision.contenu, texteInstance);
  if (contenu.suite === 'arreter') return contenu;
  if (avertissement !== null) poste.dire(avertissement);
  const reprises = await preparerLesImages(poste, temporaire, arbre, decision.images);
  if (reprises.suite === 'arreter') return reprises;
  return continuer({ arbre, images: reprises.faits.images });
}

/** Les étapes 6 et 7 : écrire dans le dépôt ce qui a été composé. */
async function ecrire(
  poste: Poste,
  temporaire: string,
  contenu: DecisionDeRemplissage['contenu'],
  compose: Composition,
): Promise<Etape<{ imagesPosees: boolean }>> {
  const ecrit = await ecrireDansLeDepot(poste, compose.arbre, contenu);
  if (ecrit.suite === 'arreter') return ecrit;
  const amorcee = await amorcerLaBrancheDesImages(poste, temporaire, compose.images);
  if (amorcee.suite === 'arreter') return amorcee;
  return continuer({ imagesPosees: compose.images !== null });
}

/** Dit la fin de la préparation (le refus, ou ce qu'il reste à envoyer) et rend le code de sortie. */
function conclure(cible: string, issue: Etape<{ imagesPosees: boolean }>, sortie?: SortieDeLaPreparation): { code: number } {
  if (issue.suite === 'arreter') {
    sortie?.error(issue.message);
    return { code: 1 };
  }
  sortie?.log(`À envoyer : git -C ${cible} push -u origin HEAD:main${issue.faits.imagesPosees ? ' puis git push origin media' : ''}`);
  return { code: 0 };
}

/**
 * Prépare, en local seulement, le clone du dépôt du client depuis une version du produit.
 * La fin est dite avant le retrait du dossier temporaire : un retrait qui échoue ne fait pas perdre le message.
 */
export async function preparerLeDepotDuClient(
  cible: string,
  options: OptionsDeLaPreparation,
  acces: AccesDeLaPreparation,
  sortie?: SortieDeLaPreparation,
): Promise<{ code: number }> {
  const poste: Poste = {
    cible,
    options,
    executer: acces.executer,
    fichiers: acces.fichiers,
    dire: (message) => sortie?.log(message),
  };
  const avantLEcriture: Poste = { ...poste, executer: signalerLesCommandesAbsentes(acces.executer) };
  const verifie = await arreterSansRienEcrire(() => verifierLaDemande(avantLEcriture));
  if (verifie.suite === 'arreter') return conclure(cible, verifie, sortie);
  const cree = await arreterSansRienEcrire(async () => continuer(await poste.fichiers.creerUnDossierTemporaire('depot-du-client-')));
  if (cree.suite === 'arreter') return conclure(cible, cree, sortie);
  const temporaire = cree.faits;
  try {
    const compose = await arreterSansRienEcrire(() => composer(avantLEcriture, temporaire, verifie.faits));
    if (compose.suite === 'arreter') return conclure(cible, compose, sortie);
    return conclure(cible, await ecrire(poste, temporaire, verifie.faits.decision.contenu, compose.faits), sortie);
  } finally {
    poste.fichiers.retirer(temporaire);
  }
}
