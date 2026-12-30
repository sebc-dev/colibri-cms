/**
 * Pourquoi le dépôt désigné au geste `controler` ne se lit pas. Git rend le même code pour un dossier
 * hors de tout dépôt et pour un dépôt qu'il refuse ou ne sait pas lire (propriétaire douteux,
 * configuration abîmée), et son texte peut être traduit : « pas un dépôt versionné » n'est dit que si le
 * disque ne porte aucune marque d'un dépôt ; sinon la raison donnée par git est rendue telle quelle.
 */
import { raisonDUneCommande } from './depot-du-client.ts';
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

/** `.git` : dépôt avec ses fichiers ; `HEAD` : dépôt nu, ou intérieur d'un dépôt. */
const MARQUES_D_UN_DEPOT = ['.git', 'HEAD'];

/** Le dossier ou l'un de ses parents porte-t-il la marque d'un dépôt ? */
function porteUneMarque(cheminReel: string, disque: DisqueDuPoste): boolean {
  let dossier = cheminReel;
  while (!MARQUES_D_UN_DEPOT.some((marque) => disque.existe(`${dossier}/${marque}`))) {
    if (dossier === '') return false;
    dossier = dossier.slice(0, dossier.lastIndexOf('/'));
  }
  return true;
}

type ConstatDuDisque = 'absent' | 'sans-marque' | 'indecis';

function constaterSurLeDisque(depot: string, disque: DisqueDuPoste): ConstatDuDisque {
  let cheminReel: string;
  try {
    cheminReel = disque.cheminReel(depot);
  } catch (erreur) {
    return estUneAbsence(erreur) ? 'absent' : 'indecis';
  }
  try {
    return porteUneMarque(cheminReel, disque) ? 'indecis' : 'sans-marque';
  } catch {
    return 'indecis';
  }
}

/** Une erreur du disque qui dit le chemin absent ; toute autre (droit refusé…) ne le dit pas. */
export function estUneAbsence(erreur: unknown): boolean {
  const code = (erreur as { code?: unknown } | null)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

/** L'échec d'une lecture dont la cause n'est pas reconnue : la raison donnée par git, quand il l'a dite. */
export function depotNonLu(depot: string, sortie: SortieDeCommande): DepotIllisible {
  const raison = raisonDUneCommande('git', sortie);
  const detail = raison === '' ? '' : ` (${raison})`;
  return new DepotIllisible(`Le dépôt « ${depot} » n'a pas pu être lu${detail}.`);
}

/** Lève `DepotIllisible`, avec la cause, si le dossier désigné n'est pas la copie de travail d'un dépôt. */
export async function exigerUnDepot(depot: string, executer: Executeur, disque: DisqueDuPoste): Promise<void> {
  const question = await executer('git', ['-C', depot, 'rev-parse', '--is-inside-work-tree'], {});
  if (question.code === 0) {
    if (question.stdout.trim() === 'true') return;
    throw new DepotIllisible(`Le dossier « ${depot} » est un dépôt versionné sans copie de travail ; désigner un clone du dépôt.`);
  }
  const constat = constaterSurLeDisque(depot, disque);
  if (constat === 'absent') throw new DepotIllisible(`Le dossier « ${depot} » n'existe pas.`);
  if (constat === 'sans-marque') throw new DepotIllisible(`Le dossier « ${depot} » n'est pas un dépôt versionné.`);
  throw depotNonLu(depot, question);
}
