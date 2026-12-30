/**
 * Pourquoi le dépôt désigné au geste `controler` ne se lit pas. Git rend le même code pour un dossier
 * hors de tout dépôt et pour un dépôt qu'il refuse ou ne sait pas lire (propriétaire douteux,
 * configuration abîmée), et son texte peut être traduit : « pas un dépôt versionné » n'est dit que si le
 * disque ne porte aucune marque d'un dépôt ; sinon la raison donnée par git est rendue telle quelle.
 * La même recherche des marques juge l'emplacement où `inventaire` doit écrire.
 */
import { cheminPourUnMessage, raisonDUneCommande, raisonDUneErreur } from './depot-du-client.ts';
import type { Executeur, SortieDeCommande } from './plateforme-de-livraison.ts';

/** L'arrêt du contrôle quand le dépôt désigné ne peut pas être lu ; la phrase propre au geste s'y ajoute. */
export class DepotIllisible extends Error {}

/** Ce que la recherche des marques d'un dépôt demande au disque. */
export interface DisqueDuPoste {
  /** Chemin absolu, liens suivis ; lève quand le chemin est absent ou illisible. */
  readonly cheminReel: (chemin: string) => string;
  /** Faux seulement si le chemin est absent ; lève quand le disque ne peut pas le dire. */
  readonly existe: (chemin: string) => boolean;
}

/** Ce qui accompagne `HEAD` dans un dépôt nu ou à l'intérieur d'un dépôt : l'un des deux suffit, un dépôt abîmé peut avoir perdu l'autre. */
const VOISINS_DE_HEAD = ['objects', 'refs'];

/**
 * Ce dossier porte-t-il la marque d'un dépôt ? `.git` : dépôt avec ses fichiers ; `HEAD` : dépôt nu, ou intérieur d'un
 * dépôt. `headSeulSuffit` faux : un `HEAD` sans `objects` ni `refs` à côté de lui n'est qu'un fichier de ce nom.
 */
function estMarque(dossier: string, disque: DisqueDuPoste, headSeulSuffit: boolean): boolean {
  if (disque.existe(`${dossier}/.git`)) return true;
  if (!disque.existe(`${dossier}/HEAD`)) return false;
  return headSeulSuffit || VOISINS_DE_HEAD.some((voisin) => disque.existe(`${dossier}/${voisin}`));
}

/** Le dossier ou l'un de ses parents porte-t-il la marque d'un dépôt ? */
function porteUneMarque(cheminReel: string, disque: DisqueDuPoste, headSeulSuffit: boolean): boolean {
  let dossier = cheminReel;
  while (!estMarque(dossier, disque, headSeulSuffit)) {
    if (dossier === '') return false;
    dossier = dossier.slice(0, dossier.lastIndexOf('/'));
  }
  return true;
}

/** `indecis` : le disque n'a pas pu répondre. */
type ConstatDuDisque = 'absent' | 'sans-marque' | 'marque' | 'indecis';

/**
 * Ce que le disque dit d'un chemin : absent, sans aucune marque d'un dépôt, ou marqué (lui ou l'un de ses parents).
 * `headSeulSuffit` : vrai pour le dépôt qu'on désigne, où un `HEAD` seul appelle la raison de git ; faux pour un
 * emplacement où écrire, qu'un fichier nommé `HEAD` quelque part au-dessus ne doit pas condamner.
 */
export function constaterSurLeDisque(depot: string, disque: DisqueDuPoste, headSeulSuffit = true): ConstatDuDisque {
  let cheminReel: string;
  try {
    cheminReel = disque.cheminReel(depot);
  } catch (erreur) {
    return estUneAbsence(erreur) ? 'absent' : 'indecis';
  }
  try {
    return porteUneMarque(cheminReel, disque, headSeulSuffit) ? 'marque' : 'sans-marque';
  } catch {
    return 'indecis';
  }
}

/** Une erreur du disque qui dit le chemin absent ; toute autre (droit refusé…) ne le dit pas. */
export function estUneAbsence(erreur: unknown): boolean {
  const code = (erreur as { code?: unknown } | null)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

/**
 * La raison d'une erreur du disque, en français si `raisons` la connaît ; `null` si l'erreur ne vient pas du disque : un
 * défaut de l'outil relevé par Node porte aussi un code, mais de la forme `ERR_…`.
 */
export function raisonDuDisque(erreur: unknown, raisons: ReadonlyMap<string, string>): string | null {
  const code = (erreur as { code?: unknown } | null)?.code;
  if (!(erreur instanceof Error) || typeof code !== 'string' || !/^E[A-Z0-9]+$/.test(code)) return null;
  return raisons.get(code) ?? raisonDUneErreur(erreur.message);
}

/** Les refus de lire dits en français ; toute autre raison est rendue telle que le disque l'a donnée. */
const RAISONS_DE_NE_PAS_LIRE = new Map([
  ['ENOENT', 'fichier introuvable'],
  ['EACCES', 'droit de lecture refusé'],
  ['EPERM', 'droit de lecture refusé'],
  ['EISDIR', "c'est un dossier"],
  ['ENOTDIR', "le chemin désigné n'est pas un dossier"],
]);

/** Le refus d'`instance.json` par le disque, expliqué ; `null` si l'erreur ne vient pas du disque. */
export function fichierDInstanceNonLu(depot: string, erreur: unknown): DepotIllisible | null {
  const raison = raisonDuDisque(erreur, RAISONS_DE_NE_PAS_LIRE);
  if (raison === null) return null;
  return new DepotIllisible(`Le fichier « instance.json » attendu dans « ${cheminPourUnMessage(depot)} » n'a pas pu être lu (${raison}).`);
}

/**
 * L'échec d'une lecture dont la cause n'est pas reconnue : la raison donnée par git, quand il l'a dite. Le
 * chemin peut être un fichier ou un dossier ordinaire : il n'est appelé ni « dossier » ni « dépôt ».
 */
export function depotNonLu(depot: string, sortie: SortieDeCommande): DepotIllisible {
  const raison = raisonDUneCommande('git', sortie);
  const detail = raison === '' ? '' : ` (${raison})`;
  return new DepotIllisible(`Le chemin « ${cheminPourUnMessage(depot)} » n'a pas pu être lu comme un dépôt versionné${detail}.`);
}

/** Lève `DepotIllisible`, avec la cause, si le dossier désigné n'est pas la copie de travail d'un dépôt. */
export async function exigerUnDepot(depot: string, executer: Executeur, disque: DisqueDuPoste): Promise<void> {
  const chemin = cheminPourUnMessage(depot);
  const question = await executer('git', ['-C', depot, 'rev-parse', '--is-inside-work-tree'], {});
  if (question.code === 0) {
    if (question.stdout.trim() === 'true') return;
    throw new DepotIllisible(`Le dossier « ${chemin} » n'est pas la copie de travail d'un dépôt versionné ; désigner un clone du dépôt.`);
  }
  const constat = constaterSurLeDisque(depot, disque);
  if (constat === 'absent') throw new DepotIllisible(`Le dossier « ${chemin} » n'existe pas.`);
  if (constat === 'sans-marque') throw new DepotIllisible(`Le chemin « ${chemin} » n'est pas un dépôt versionné.`);
  throw depotNonLu(depot, question);
}
