/**
 * Inventaire de livraison (ticket 09, ADR-0005, ADR-0035) : la liste déclarée
 * des clés et liaisons que le produit lit, confrontée à ce que la plateforme
 * observe. Fonction pure (liste + observations -> texte). Aucun champ de
 * valeur : seuls des noms entrent ici, jamais ce que ces noms désignent.
 * Les réponses de la plateforme et celle de git sur l'emplacement où écrire sont
 * lues ici aussi, sur leur texte : une forme non reconnue n'est jamais devinée.
 */
import { cheminPourUnMessage, raisonDUneErreur } from './depot-du-client.ts';
import { messageDeCommandeIntrouvable, type SortieDeCommande } from './plateforme-de-livraison.ts';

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

/**
 * Le refus de l'emplacement désigné pour l'inventaire, jugé sur la réponse de git à « ce dossier est-il dans un
 * dépôt versionné ? » ; `null` seulement si git a dit qu'il n'est dans aucun : le doute est un refus.
 */
export function refusDeLEmplacement(dossier: string, reponse: SortieDeCommande): string | null {
  const emplacement = cheminPourUnMessage(dossier);
  if (reponse.introuvable === true) return `${messageDeCommandeIntrouvable('git')} L'inventaire n'a pas été écrit.`;
  if (reponse.code === 0 && reponse.stdout.trim() === 'true') {
    return `L'emplacement « ${emplacement} » est dans un dépôt versionné : l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt ; l'inventaire n'a pas été écrit.`;
  }
  if (/No such file or directory|not a directory|cannot change to/i.test(reponse.stderr)) {
    return `L'emplacement « ${emplacement} » n'existe pas (aucun dossier n'est créé) ; l'inventaire n'a pas été écrit.`;
  }
  if (reponse.code !== 0 && /not a git repository/i.test(reponse.stderr)) return null;
  const raison = raisonDUneErreur(reponse.stderr.trim()) || 'réponse inattendue';
  return `Impossible de vérifier que l'emplacement « ${emplacement} » est hors de tout dépôt versionné (git : ${raison}) ; l'inventaire n'a pas été écrit.`;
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
export function nomsDeLaReponse(texte: string, cles: readonly string[]): string[] | null {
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
export function horairesDeLaReponse(texte: string): string[] | null {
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
