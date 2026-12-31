/**
 * Inventaire de livraison (ticket 09, ADR-0005, ADR-0035) : la liste déclarée
 * des clés et liaisons que le produit lit, confrontée à ce que la plateforme
 * observe. Fonction pure (liste + observations -> texte). Aucun champ de
 * valeur : seuls des noms entrent ici, jamais ce que ces noms désignent.
 * Les réponses de la plateforme et celle de git sur l'emplacement où écrire sont
 * lues ici aussi, sur leur texte : une forme non reconnue n'est jamais devinée.
 */
import { cheminPourUnMessage, raisonDUneErreur } from './depot-du-client.ts';
import { constaterSurLeDisque, fichierDInstanceNonLu, raisonDuDisque, type DisqueDuPoste } from './depot-illisible.ts';
import { lireLeFichierDInstance } from './fichier-d-instance.ts';
import {
  NOM_DE_LA_BASE,
  messageDeCommandeIntrouvable,
  type Lecteur,
  type SortieDeCommande,
} from './plateforme-de-livraison.ts';

export interface EntreeDeclaree {
  nom: string;
  /** Un des lieux d'ADR-0005 : liaison de déploiement, secret du compte, Workers Builds. */
  lieu: string;
  portee: string;
  gratuit: boolean;
  /** Le geste que l'absence de l'entrée refuse. */
  geste: string;
}

export const ENTREES_DECLAREES: readonly EntreeDeclaree[] = [
  {
    nom: 'DB',
    lieu: 'liaison de la configuration de déploiement',
    portee: 'Worker du site',
    gratuit: true,
    geste: "toute lecture ou écriture des pages, des réglages et des demandes",
  },
  {
    nom: 'ASSETS',
    lieu: 'liaison de la configuration de déploiement',
    portee: 'Worker du site',
    gratuit: true,
    geste: 'le service des pages publiées et des fichiers statiques',
  },
  {
    nom: 'EXPEDITEUR_CODE_CONNEXION',
    lieu: 'liaison de la configuration de déploiement',
    portee: 'Worker du site',
    gratuit: true,
    geste: "l'envoi du code de connexion à l'adresse autorisée",
  },
  {
    nom: 'JETON_DEPOT',
    lieu: 'secret du compte Cloudflare, Worker du site',
    portee: 'écriture du dépôt de publication',
    gratuit: true,
    geste: "la publication du site vers le dépôt",
  },
  {
    nom: 'JETON_ADRESSES_EMAIL',
    lieu: 'secret du compte Cloudflare, Worker du site',
    portee: 'lecture des adresses vérifiées du compte',
    gratuit: true,
    geste: "la constatation d'une adresse vérifiée par la plateforme",
  },
  {
    nom: 'COLIBRI_CLE_LECTURE_DEPOT',
    lieu: 'variable de Workers Builds',
    portee: 'lecture du dépôt à la construction',
    gratuit: true,
    geste: 'aucun geste — clé facultative, la construction récupère les images sans elle',
  },
];

export interface Observations {
  /** Noms des secrets posés sur le Worker. */
  secretsPoses: string[];
  /** Nom de la base rattachée, ou null. */
  base: string | null;
  /** Horaire(s) du déclencheur en service, tels que rendus par la plateforme ; liste vide = aucun. */
  declencheur: string | readonly string[];
  domaine: string | null;
  /** Nom du compte du client sur le dépôt (jamais comparé aux membres du compte de la plateforme). */
  client: string;
  /** Adresse du client sur le compte de la plateforme, donnée par qui livre. */
  clientDuCompte: string;
  membresDuCompte: string[];
  collaborateursDuDepot: string[];
  /** Liaisons de la configuration de déploiement effective. */
  liaisons?: string[];
}

function cellule(texte: string): string {
  return texte.replaceAll('|', '/');
}

function ligne(...cellules: string[]): string {
  return `| ${cellules.map(cellule).join(' | ')} |`;
}

function personnes(
  titre: string,
  noms: string[],
  client: string,
): string[] {
  const attendu = client.trim().toLowerCase();
  return noms.map((nom) =>
    ligne(titre, nom, nom.trim().toLowerCase() === attendu ? 'le client' : 'à retirer'),
  );
}

export function composerLInventaire(
  entrees: readonly EntreeDeclaree[],
  obs: Observations,
  jour: string,
): string {
  const connus = new Set(entrees.map((e) => e.nom));
  const poses = new Set(obs.secretsPoses);
  const liaisons = new Set(obs.liaisons ?? []);
  const horaires = typeof obs.declencheur === 'string' ? [obs.declencheur] : obs.declencheur;
  const sortie: string[] = [
    `# Inventaire de livraison — ${jour}`,
    '',
    'Colonnes « au nom de » et « où la valeur est rangée » : à remplir à la main.',
    '',
    '## Clés et liaisons',
    '',
    ligne('nom', 'lieu', 'portée', 'service gratuit', 'état', 'au nom de', 'où la valeur est rangée'),
    ligne('---', '---', '---', '---', '---', '---', '---'),
  ];
  for (const e of entrees) {
    const present = e.nom === 'DB' ? obs.base !== null : poses.has(e.nom) || liaisons.has(e.nom);
    const etat = present ? 'posé' : `absent — refuse : ${e.geste}`;
    sortie.push(ligne(e.nom, e.lieu, e.portee, e.gratuit ? 'oui' : 'non', etat, '', ''));
  }
  for (const nom of obs.secretsPoses) {
    if (connus.has(nom)) continue;
    sortie.push(ligne(nom, 'secret du compte Cloudflare', '', '', 'inconnu du produit', '', ''));
  }
  sortie.push(
    '',
    '## Valeurs observées',
    '',
    ligne('Domaine', obs.domaine ?? 'non relevé'),
    ligne(
      'Déclencheur',
      horaires.length === 0 ? "aucun déclencheur n'est en service" : horaires.join(', '),
    ),
    ligne('Base rattachée', obs.base ?? 'aucune'),
    '',
    '## Personnes avec accès',
    '',
    ...personnes('membre du compte', obs.membresDuCompte, obs.clientDuCompte),
    ...personnes('collaborateur du dépôt', obs.collaborateursDuDepot, obs.client),
    '',
  );
  return sortie.join('\n');
}

/** Pourquoi git n'a pas pu entrer dans le dossier désigné, dit en français ; toute autre raison est rendue telle quelle. */
const ENTREES_REFUSEES = new Map([
  ['No such file or directory', "n'existe pas (aucun dossier n'est créé)"],
  ['Not a directory', "n'est pas un dossier"],
  ['Permission denied', "n'est pas accessible (droit d'accès refusé)"],
]);

const PAS_DANS_UN_DEPOT =
  "l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt ; l'inventaire n'a pas été écrit.";

function raisonDeGit(erreur: string): string {
  return raisonDUneErreur(erreur) || 'réponse inattendue';
}

function emplacementInverifiable(emplacement: string, raison: string): string {
  return `Impossible de vérifier que l'emplacement « ${emplacement} » est hors de tout dépôt versionné (${raison}) ; l'inventaire n'a pas été écrit.`;
}

/**
 * Le refus d'un emplacement où git, entré dans le dossier, n'a pas lu de dépôt. Quand le dépôt est là mais ne se lit pas
 * (arbre de travail ou sous-module dont le dépôt a disparu), git répond, selon sa version, « pas un dépôt » ou autre
 * chose : la marque restée sur le disque est donc cherchée d'abord. Un emplacement disparu depuis la réponse de git n'en
 * porte aucune : c'est le contrôle de l'écriture qui le dit.
 */
function refusSelonLeDisque(dossier: string, erreurDeGit: string, disque: DisqueDuPoste): string | null {
  const emplacement = cheminPourUnMessage(dossier);
  const constat = constaterSurLeDisque(dossier, disque, false);
  if (constat === 'marque') {
    return `L'emplacement « ${emplacement} », ou un dossier qui le contient, porte la marque d'un dépôt versionné (« .git » ou « HEAD ») que git n'a pas pu lire (${raisonDeGit(erreurDeGit)}) : ${PAS_DANS_UN_DEPOT}`;
  }
  if (!/not a git repository/i.test(erreurDeGit)) return emplacementInverifiable(emplacement, `git : ${raisonDeGit(erreurDeGit)}`);
  return constat === 'indecis' ? emplacementInverifiable(emplacement, "le disque n'a pas pu être lu") : null;
}

/**
 * Le refus de l'emplacement désigné pour l'inventaire, jugé sur la réponse de git à « ce dossier est-il dans un
 * dépôt versionné ? » ; `null` seulement si git a dit qu'il n'est dans aucun et que le disque n'en porte pas la
 * marque : le doute est un refus.
 */
export function refusDeLEmplacement(dossier: string, reponse: SortieDeCommande, disque: DisqueDuPoste): string | null {
  const emplacement = cheminPourUnMessage(dossier);
  if (reponse.introuvable === true) return `${messageDeCommandeIntrouvable('git')} L'inventaire n'a pas été écrit.`;
  if (reponse.code === 0 && reponse.stdout.trim() === 'true') {
    return `L'emplacement « ${emplacement} » est dans un dépôt versionné : ${PAS_DANS_UN_DEPOT}`;
  }
  const erreur = reponse.stderr.trim();
  const entreeRefusee = erreur.includes('cannot change to ');
  // La raison est lue après le dernier « : » : le chemin, cité avant elle, peut porter n'importe quels mots.
  const constat = entreeRefusee ? ENTREES_REFUSEES.get(erreur.slice(erreur.lastIndexOf(': ') + 2)) : undefined;
  if (constat !== undefined) return `L'emplacement « ${emplacement} » ${constat} ; l'inventaire n'a pas été écrit.`;
  if (!entreeRefusee && reponse.code !== 0) return refusSelonLeDisque(dossier, erreur, disque);
  return emplacementInverifiable(emplacement, `git : ${raisonDeGit(erreur)}`);
}

/** Les refus d'écrire dits en français ; toute autre raison est rendue telle que le disque l'a donnée. */
const RAISONS_DE_NE_PAS_ECRIRE = new Map([
  ['EACCES', "droit d'écriture refusé"],
  ['EPERM', "droit d'écriture refusé"],
  ['EROFS', 'le disque est en lecture seule'],
  ['ENOSPC', 'le disque est plein'],
  ['EISDIR', 'un dossier porte déjà ce nom'],
  ['ENOENT', "le dossier n'existe plus"],
]);

/**
 * Le nom du fichier du jour est pris : un inventaire n'est jamais remplacé, ses colonnes remplies à la main seraient
 * perdues.
 */
function refusDeRemplacer(dossier: string, nomDuFichier: string): string {
  return `L'emplacement « ${cheminPourUnMessage(dossier)} » porte déjà « ${nomDuFichier} », qui n'est pas remplacé : le renommer ou le retirer, puis relancer ; l'inventaire n'a pas été écrit.`;
}

/**
 * Vrai si le disque a trouvé le nom final déjà pris. Le même code à l'ouverture (`open`) vise le fichier provisoire,
 * pas l'inventaire.
 */
function leNomEstPris(erreur: unknown): boolean {
  return estUnObjet(erreur) && erreur.code === 'EEXIST' && erreur.syscall !== 'open';
}

/** Les codes par lesquels un disque dit qu'il ne connaît pas le lien dur ; `EPERM` est celui de Linux. */
const LIEN_REFUSE = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS']);

/**
 * Vrai si le disque a refusé la mise en place elle-même, faute de connaître le lien dur : les droits du dossier ne sont
 * pas en cause, et l'outil ne se rabat pas sur un renommage, qui pourrait remplacer un inventaire.
 */
function leDisqueRefuseLaMiseEnPlace(erreur: unknown): boolean {
  return estUnObjet(erreur) && erreur.syscall === 'link' && typeof erreur.code === 'string' && LIEN_REFUSE.has(erreur.code);
}

/** Le refus du disque de recevoir l'inventaire, constaté d'avance ou en écrivant ; `null` si l'erreur ne vient pas du disque. */
export function refusDEcriture(dossier: string, nomDuFichier: string, erreur: unknown): string | null {
  if (leNomEstPris(erreur)) return refusDeRemplacer(dossier, nomDuFichier);
  const raison = leDisqueRefuseLaMiseEnPlace(erreur)
    ? "ce disque ne permet pas de poser le fichier sans risquer d'en remplacer un autre ; désigner un dossier sur un autre disque"
    : raisonDuDisque(erreur, RAISONS_DE_NE_PAS_ECRIRE);
  if (raison === null) return null;
  return `L'emplacement « ${cheminPourUnMessage(dossier)} » ne peut pas recevoir le fichier « ${nomDuFichier} » (${raison}) ; l'inventaire n'a pas été écrit.`;
}

/** Une réponse JSON ; `undefined`, qu'aucun JSON ne rend, si le texte n'en est pas. */
function lireLeJson(texte: string): unknown {
  try {
    return JSON.parse(texte);
  } catch {
    return undefined;
  }
}

function estUnObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null;
}

/** La liste d'une réponse, nue ou sous `result` ; `null` si elle n'en porte pas ou si la plateforme dit un échec. */
function listeDeLaReponse(brut: unknown): unknown[] | null {
  if (Array.isArray(brut)) return brut as unknown[];
  if (!estUnObjet(brut) || brut.success === false) return null;
  return Array.isArray(brut.result) ? brut.result : null;
}

/** Le premier texte trouvé dans l'élément, clé après clé (`user.email` descend d'un niveau) ; `null` si aucune n'en porte. */
function nomDeLElement(element: Record<string, unknown>, cles: readonly string[]): string | null {
  for (const cle of cles) {
    const valeur = cle.split('.').reduce<unknown>((objet, nom) => (estUnObjet(objet) ? objet[nom] : undefined), element);
    if (typeof valeur === 'string') return valeur;
  }
  return null;
}

/**
 * Les noms d'une réponse de la plateforme ; `null` si la réponse est illisible ou si un de ses objets n'a pas de
 * nom sous les clés désignées.
 */
function nomsDeLaReponse(texte: string, cles: readonly string[]): string[] | null {
  const liste = listeDeLaReponse(lireLeJson(texte));
  if (liste === null) return null;
  const noms: string[] = [];
  for (const element of liste) {
    if (typeof element === 'string') noms.push(element);
    if (!estUnObjet(element)) continue;
    const nom = nomDeLElement(element, cles);
    if (nom === null) return null;
    noms.push(nom);
  }
  return noms;
}

/** Horaires (cron) d'une réponse de la plateforme ; `null` si la forme n'est pas reconnue. */
function horairesDeLaReponse(texte: string): string[] | null {
  const brut = lireLeJson(texte);
  if (!estUnObjet(brut) || brut.success !== true || !estUnObjet(brut.result)) return null;
  const { schedules } = brut.result;
  if (!Array.isArray(schedules)) return null;
  const crons: string[] = [];
  for (const horaire of schedules as unknown[]) {
    if (!estUnObjet(horaire) || typeof horaire.cron !== 'string' || horaire.cron === '') return null;
    crons.push(horaire.cron);
  }
  return crons;
}

type Etape<Faits> =
  | { readonly suite: 'continuer'; readonly faits: Faits }
  | { readonly suite: 'arreter'; readonly message: string };

/** Ce que l'inventaire tient du fichier d'instance. */
export interface InstanceAInventorier {
  readonly domaine: string;
  readonly depotDePublication: string;
  readonly compteCloudflare: string;
}

/** Lit le fichier d'instance ; l'inventaire a besoin du dépôt de publication et du compte, facultatifs ailleurs. */
export async function lireLInstanceAInventorier(depot: string, lire: Lecteur): Promise<Etape<InstanceAInventorier>> {
  let valeurs;
  try {
    valeurs = lireLeFichierDInstance(String(await lire(`${depot}/instance.json`, 'utf8')));
  } catch (erreur) {
    const nonLu = fichierDInstanceNonLu(depot, erreur);
    if (nonLu !== null) return { suite: 'arreter', message: `${nonLu.message} L'inventaire n'a pas été écrit.` };
    return { suite: 'arreter', message: raisonDUneErreur(erreur instanceof Error ? erreur.message : String(erreur)) };
  }
  const { domain: domaine, depotDePublication, compteCloudflare } = valeurs;
  if (!depotDePublication) return { suite: 'arreter', message: 'instance.json : le champ depotDePublication est manquant.' };
  if (!compteCloudflare) return { suite: 'arreter', message: 'instance.json : le champ compteCloudflare est manquant.' };
  return { suite: 'continuer', faits: { domaine, depotDePublication, compteCloudflare } };
}

type Lecture = 'secrets' | 'bases' | 'membres' | 'collaborateurs' | 'horaires';
type Releves = Record<Lecture, string[]>;

/** Les lectures dans l'ordre où elles sont jugées : le nom dit dans un refus, la commande, et ce qu'on en tire. */
const LECTURES: readonly {
  readonly lecture: Lecture;
  readonly nom: string;
  readonly commande: string;
  readonly relever: (texte: string) => string[] | null;
}[] = [
  { lecture: 'secrets', nom: 'secrets posés', commande: 'wrangler', relever: (texte) => nomsDeLaReponse(texte, ['name']) },
  { lecture: 'bases', nom: 'bases', commande: 'wrangler', relever: (texte) => nomsDeLaReponse(texte, ['name']) },
  {
    lecture: 'membres',
    nom: 'membres du compte',
    commande: 'interroger',
    relever: (texte) => nomsDeLaReponse(texte, ['user.email', 'login']),
  },
  {
    lecture: 'collaborateurs',
    nom: 'collaborateurs du dépôt',
    commande: 'gh',
    relever: (texte) => nomsDeLaReponse(texte, ['login']),
  },
  { lecture: 'horaires', nom: 'déclencheur hebdomadaire', commande: 'interroger', relever: horairesDeLaReponse },
];

/**
 * Ce que disent les cinq réponses, ou le message de la première qui arrête l'inventaire. Une commande introuvable se
 * nomme avant toute lecture de code : ce n'est pas un refus d'accès.
 */
export function jugerLesReponses(reponses: Readonly<Record<Lecture, SortieDeCommande>>): Etape<Releves> {
  const absente = LECTURES.find(({ lecture }) => reponses[lecture].introuvable === true);
  if (absente !== undefined) {
    return { suite: 'arreter', message: `${messageDeCommandeIntrouvable(absente.commande)} L'inventaire n'a pas été écrit.` };
  }
  const faits: Releves = { secrets: [], bases: [], membres: [], collaborateurs: [], horaires: [] };
  for (const { lecture, nom, relever } of LECTURES) {
    const { code, stdout } = reponses[lecture];
    const noms = code === 0 ? relever(stdout) : null;
    if (noms === null) {
      return {
        suite: 'arreter',
        message: `La lecture « ${nom} » a échoué ou est illisible ; vérifier la connexion ou la clé d'accès. L'inventaire n'a pas été écrit.`,
      };
    }
    faits[lecture] = noms;
  }
  return { suite: 'continuer', faits };
}

/** Les observations de l'inventaire : l'instance, l'adresse du client sur le compte, et les noms relevés. */
export function observer(instance: InstanceAInventorier, clientDuCompte: string, releves: Releves): Observations {
  return {
    secretsPoses: releves.secrets,
    base: releves.bases.includes(NOM_DE_LA_BASE) ? NOM_DE_LA_BASE : null,
    declencheur: releves.horaires,
    domaine: instance.domaine,
    client: instance.depotDePublication.split('/')[0] ?? '',
    clientDuCompte,
    membresDuCompte: releves.membres,
    collaborateursDuDepot: releves.collaborateurs,
    liaisons: ENTREES_DECLAREES.filter((e) => e.lieu.startsWith('liaison')).map((e) => e.nom),
  };
}
