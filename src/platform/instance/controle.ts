/**
 * Contrôle d'une instance avant mise en service (ADR-0034, I8 ; geste `controler`
 * de `scripts/livraison.mjs`). Les jugements sont purs : ils reçoivent des textes déjà
 * lus et rendent la liste des refus { champ, motif }, vide quand l'instance est prête.
 * `jugerLeDepot` les enchaîne sur ce que lisent les accès reçus en paramètre ; rien
 * n'est écrit. La forme des valeurs reste jugée par `fichier-d-instance.ts` (seul
 * point de validation).
 */
import { fichierDInstanceNonLu } from './depot-illisible.ts';
import { lireLeFichierDInstance } from './fichier-d-instance.ts';
import { CommandeIntrouvable, type Lecteur } from './plateforme-de-livraison.ts';

export interface Refus {
  champ: string;
  motif: string;
}

const DOMAINE_D_EXEMPLE = 'exemple.colibri.test';
const COMPTE_D_EXEMPLE = '0123456789abcdef0123456789abcdef';
const SUFFIXES_RESERVES = ['.test', '.example'];
const DOMAINES_RESERVES = ['example.com', 'example.org'];

function sousDomaineDe(hote: string, domaine: string): boolean {
  return hote === domaine || hote.endsWith(`.${domaine}`);
}

function domaineReserve(domaine: string): boolean {
  const d = domaine.toLowerCase();
  return (
    SUFFIXES_RESERVES.some((s) => d.endsWith(s)) ||
    DOMAINES_RESERVES.some((r) => sousDomaineDe(d, r))
  );
}

export function controlerLeFichierDInstance(texte: string): Refus[] {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return [{ champ: 'instance.json', motif: "le fichier est vide ou n'est pas du JSON lisible" }];
  }
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) {
    return [{ champ: 'instance.json', motif: 'le fichier doit contenir un objet' }];
  }

  const refus: Refus[] = [];
  const source = brut as Record<string, unknown>;
  const manquants = ['depotDePublication', 'compteCloudflare'].filter(
    (nom) => source[nom] === undefined || source[nom] === null,
  );
  for (const nom of manquants) refus.push({ champ: nom, motif: 'champ manquant' });
  const contenu: Record<string, unknown> = Object.fromEntries(
    Object.entries(source).filter(([nom]) => !manquants.includes(nom)),
  );

  let valeurs;
  try {
    valeurs = lireLeFichierDInstance(JSON.stringify(contenu));
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : String(erreur);
    const champ = /le champ (\w+)/.exec(message)?.[1] ?? 'instance.json';
    refus.push({ champ, motif: message });
    return refus;
  }

  const domaine = valeurs.domain.toLowerCase();
  if (sousDomaineDe(domaine, DOMAINE_D_EXEMPLE)) {
    refus.push({ champ: 'domain', motif: "valeur d'exemple du produit à remplacer" });
  } else if (domaineReserve(domaine)) {
    refus.push({ champ: 'domain', motif: 'nom de domaine réservé, qui ne peut pas être celui d’une instance' });
  }

  const hoteExpediteur = valeurs.senderAddress.slice(valeurs.senderAddress.lastIndexOf('@') + 1).toLowerCase();
  if (sousDomaineDe(hoteExpediteur, DOMAINE_D_EXEMPLE)) {
    refus.push({ champ: 'senderAddress', motif: "adresse d'exemple du produit à remplacer" });
  } else if (!sousDomaineDe(hoteExpediteur, domaine)) {
    refus.push({
      champ: 'senderAddress',
      motif: "l'adresse n'appartient ni au nom de domaine de l'instance ni à l'un de ses sous-domaines",
    });
  }

  if (valeurs.compteCloudflare === COMPTE_D_EXEMPLE) {
    refus.push({ champ: 'compteCloudflare', motif: "identifiant de compte d'exemple du produit à remplacer" });
  }
  return refus;
}

export interface FichierVersionne {
  chemin: string;
  texte: string;
}

/** Formes de clé d'accès connues : dépôt de publication (github_pat_, ghp_ et voisins) et préfixes Cloudflare. */
const FORMES_DE_CLE = [
  /github_pat_\w{20,}/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\bcf(?:ut|at|k)_[A-Za-z0-9_-]{20,}/,
];

/** Identifiants désignés retenus : espaces de bord retirés, vides écartés. */
function identifiantsCherches(proscrits: readonly string[]): string[] {
  return proscrits.map((p) => p.trim()).filter((p) => p !== '');
}

/** Identifiants désignés présents dans le texte, comparaison insensible à la casse, dans l'ordre reçu. */
function identifiantsTrouves(texte: string, cherches: readonly string[]): string[] {
  const bas = texte.toLowerCase();
  return cherches.filter((proscrit) => bas.includes(proscrit.toLowerCase()));
}

/** Chemin affiché : chaque caractère de contrôle devient son échappement visible \xHH. */
function cheminAffichable(chemin: string): string {
  return Array.from(chemin, (c) => {
    const code = c.codePointAt(0) ?? 0;
    const controle = code <= 0x1f || (code >= 0x7f && code <= 0x9f);
    return controle ? String.raw`\x${code.toString(16).padStart(2, '0')}` : c;
  }).join('');
}

/**
 * Contrôle des fichiers versionnés (design D8, familles 2 et 3) : refuse tout
 * identifiant désigné de l'intégrateur (insensible à la casse, y compris dans un
 * mot plus long) et toute valeur à forme de clé. Pour une clé, le refus nomme le
 * fichier et la ligne, jamais la valeur ni un fragment. Les proscrits viennent de
 * la seule ligne de commande ; la fonction ne lit rien.
 */
export function controlerLesFichiersVersionnes(
  fichiers: readonly FichierVersionne[],
  proscrits: readonly string[],
): Refus[] {
  const refus: Refus[] = [];
  const cherches = identifiantsCherches(proscrits);
  for (const { chemin: brut, texte } of fichiers) {
    const chemin = cheminAffichable(brut);
    for (const proscrit of identifiantsTrouves(texte, cherches)) {
      refus.push({ champ: chemin, motif: `contient l'identifiant désigné « ${proscrit} »` });
    }
    texte.split(/\r?\n/).forEach((ligne, i) => {
      if (FORMES_DE_CLE.some((forme) => forme.test(ligne))) {
        refus.push({ champ: `${chemin} (ligne ${String(i + 1)})`, motif: "valeur à forme de clé d'accès" });
      }
    });
  }
  return refus;
}

/** Un enregistrement de l'historique, tel que lu par l'accès `historique` (champs bruts, sans .mailmap). */
export interface EnregistrementDHistorique {
  identifiant: string;
  auteurNom: string;
  auteurAdresse: string;
  poseurNom: string;
  poseurAdresse: string;
  message: string;
}

/**
 * Contrôle de l'historique : refuse tout identifiant désigné dans l'auteur, la personne qui a posé
 * l'enregistrement ou le message (insensible à la casse). Le refus nomme l'enregistrement, l'endroit
 * et l'identifiant tel que reçu ; aucun contenu de l'historique n'est recopié.
 */
export function controlerLHistorique(
  enregistrements: readonly EnregistrementDHistorique[],
  proscrits: readonly string[],
): Refus[] {
  const refus: Refus[] = [];
  const cherches = identifiantsCherches(proscrits);
  for (const e of enregistrements) {
    const endroits: [string, string][] = [
      ["l'auteur", `${e.auteurNom}\n${e.auteurAdresse}`],
      ["la personne qui l'a posé", `${e.poseurNom}\n${e.poseurAdresse}`],
      ["le message", e.message],
    ];
    for (const [endroit, texte] of endroits) {
      for (const proscrit of identifiantsTrouves(texte, cherches)) {
        refus.push({
          champ: `historique, enregistrement ${e.identifiant}`,
          motif: `${endroit} contient l'identifiant désigné « ${proscrit} »`,
        });
      }
    }
  }
  return refus;
}

/**
 * Contrôle des anciennes versions : chaque version enregistrée d'un fichier (toutes branches, images
 * comprises) est jugée comme un fichier courant. Un identifiant désigné ou une valeur à forme de clé
 * d'accès refuse, le refus disant « ancienne version » ; il nomme le fichier (et la ligne pour une clé)
 * sans jamais recopier la valeur lue. Toujours jugé pour les clés, avec ou sans identifiant désigné.
 */
export function controlerLesAnciennesVersions(
  versions: readonly FichierVersionne[],
  proscrits: readonly string[],
): Refus[] {
  return controlerLesFichiersVersionnes(versions, proscrits).map((r) => ({
    champ: r.champ,
    motif: `ancienne version — ${r.motif}`,
  }));
}

const HISTORIQUE_ILLISIBLE: Refus = {
  champ: 'historique',
  motif: 'illisible : l’historique du dépôt n’a pas pu être contrôlé',
};

const VERSIONS_ILLISIBLES: Refus = {
  champ: 'anciennes versions',
  motif: 'illisibles : les anciennes versions des fichiers n’ont pas pu être contrôlées',
};

/**
 * Découpe la sortie de `git log -z` (six champs par enregistrement, le NUL final n'est pas un champ).
 * Un nombre de champs qui n'est pas un multiple de six est un refus : aucun enregistrement n'est tiré
 * d'un paquet tronqué.
 */
export function decouperLHistorique(sortie: string): {
  enregistrements: EnregistrementDHistorique[];
  refus: Refus[];
} {
  if (sortie === '') return { enregistrements: [], refus: [] };
  const champs = sortie.split('\0');
  if (champs.at(-1) === '') champs.pop();
  if (champs.length % 6 !== 0) return { enregistrements: [], refus: [HISTORIQUE_ILLISIBLE] };
  const enregistrements: EnregistrementDHistorique[] = [];
  for (let i = 0; i < champs.length; i += 6) {
    const [identifiant = '', auteurNom = '', auteurAdresse = '', poseurNom = '', poseurAdresse = '', message = ''] =
      champs.slice(i, i + 6);
    enregistrements.push({
      identifiant: identifiant.replace(/^\n+/, ''),
      auteurNom,
      auteurAdresse,
      poseurNom,
      poseurAdresse,
      message,
    });
  }
  return { enregistrements, refus: [] };
}

/**
 * Analyse le flux de `git cat-file --batch` reçu morceau par morceau, dans l'ordre des objets
 * attendus (un chemin par objet). Les fichiers (blob) sont rendus avec leur chemin ; les autres objets
 * sont comptés sans être rendus. Objet manquant, en-tête illisible ou flux arrêté trop tôt : refus.
 */
export function lireLeFluxDesAnciennesVersions(
  morceaux: readonly Uint8Array[],
  chemins: readonly string[],
): { versions: FichierVersionne[]; refus: Refus[] } {
  const total = morceaux.reduce((n, m) => n + m.length, 0);
  const flux = new Uint8Array(total);
  let ecrit = 0;
  for (const m of morceaux) {
    flux.set(m, ecrit);
    ecrit += m.length;
  }
  const decodeur = new TextDecoder();
  const versions: FichierVersionne[] = [];
  let position = 0;
  for (const chemin of chemins) {
    const fin = flux.indexOf(0x0a, position);
    if (fin === -1) return { versions, refus: [VERSIONS_ILLISIBLES] };
    const entete = decodeur.decode(flux.subarray(position, fin)).split(' ');
    if (entete[1] === 'missing' || entete.length < 3) return { versions, refus: [VERSIONS_ILLISIBLES] };
    const taille = Number(entete[2]);
    if (!Number.isInteger(taille) || taille < 0) return { versions, refus: [VERSIONS_ILLISIBLES] };
    const debut = fin + 1;
    if (flux.length < debut + taille + 1) return { versions, refus: [VERSIONS_ILLISIBLES] };
    if (entete[1] === 'blob') {
      versions.push({ chemin, texte: decodeur.decode(flux.subarray(debut, debut + taille)) });
    }
    position = debut + taille + 1;
  }
  return { versions, refus: [] };
}

/** Les lectures du dépôt contrôlé. Un moyen facultatif qui manque est un refus « non contrôlé », jamais un silence. */
export interface AccesDuControle {
  readonly lire: Lecteur;
  /** Lève, avec la cause, si le dossier désigné n'est pas un dépôt lisible. */
  readonly exigerUnDepot?: (depot: string) => unknown;
  /** Chemins des fichiers versionnés. */
  readonly lister?: (depot: string) => string[] | Promise<string[]>;
  readonly historique?: (depot: string) => EnregistrementDHistorique[] | Promise<EnregistrementDHistorique[]>;
  readonly anciennesVersions?: (depot: string) => FichierVersionne[] | Promise<FichierVersionne[]>;
}

interface FichiersJuges {
  readonly fichiers: FichierVersionne[];
  readonly refus: Refus[];
}

/** Juge `instance.json` ; s'il ne se lit pas, le dossier désigné est mis en cause avant le fichier. */
async function lireEtJugerLInstance(depot: string, acces: AccesDuControle): Promise<Refus[]> {
  const { lire } = acces;
  try {
    return controlerLeFichierDInstance(String(await lire(`${depot}/instance.json`, 'utf8')));
  } catch (erreur) {
    await acces.exigerUnDepot?.(depot);
    throw fichierDInstanceNonLu(depot, erreur) ?? erreur;
  }
}

/**
 * Lit un à un les fichiers versionnés. Seuls ENOENT (suivi mais supprimé) et EISDIR (sous-module, répertoire)
 * n'ont rien à contrôler ; tout autre échec est un refus : un fichier non lu ne doit pas passer pour propre.
 */
async function lireLesFichiersVersionnes(depot: string, chemins: readonly string[], lire: Lecteur): Promise<FichiersJuges> {
  const fichiers: FichierVersionne[] = [];
  const refus: Refus[] = [];
  for (const chemin of chemins) {
    try {
      fichiers.push({ chemin, texte: String(await lire(`${depot}/${chemin}`, 'utf8')) });
    } catch (erreur) {
      const code = (erreur as { code?: string } | null)?.code;
      if (code === 'ENOENT' || code === 'EISDIR') continue;
      refus.push({
        champ: chemin,
        motif: `illisible : le fichier n’a pas pu être contrôlé (${code ?? 'erreur inconnue'})`,
      });
    }
  }
  return { fichiers, refus };
}

/** Les fichiers courants, listés par l'accès « lister » : les illisibles d'abord, puis ce que portent les autres. */
async function jugerLesFichiersCourants(
  depot: string,
  acces: AccesDuControle,
  proscrits: readonly string[],
): Promise<FichiersJuges> {
  if (typeof acces.lister !== 'function') {
    return { fichiers: [], refus: [{ champ: 'fichiers versionnés', motif: 'non contrôlés' }] };
  }
  const { fichiers, refus } = await lireLesFichiersVersionnes(depot, await acces.lister(depot), acces.lire);
  return { fichiers, refus: [...refus, ...controlerLesFichiersVersionnes(fichiers, proscrits)] };
}

/** L'historique (toutes branches) : lu seulement si des identifiants sont désignés ; illisible = refus. */
async function lireEtJugerLHistorique(
  depot: string,
  acces: AccesDuControle,
  proscrits: readonly string[],
): Promise<Refus[]> {
  if (identifiantsCherches(proscrits).length === 0) return [];
  if (typeof acces.historique !== 'function') return [{ champ: 'historique', motif: 'non contrôlé' }];
  let enregistrements: EnregistrementDHistorique[];
  try {
    enregistrements = await acces.historique(depot);
  } catch (erreur) {
    if (erreur instanceof CommandeIntrouvable) throw erreur;
    return [HISTORIQUE_ILLISIBLE];
  }
  return controlerLHistorique(enregistrements, proscrits);
}

/**
 * Les anciennes versions (toutes branches) : toujours lues, avec ou sans identifiant désigné ; illisibles = refus.
 * Une version identique à un fichier courant est déjà jugée.
 */
async function lireEtJugerLesAnciennesVersions(
  depot: string,
  acces: AccesDuControle,
  proscrits: readonly string[],
  courants: readonly FichierVersionne[],
): Promise<Refus[]> {
  if (typeof acces.anciennesVersions !== 'function') return [{ champ: 'anciennes versions', motif: 'non contrôlées' }];
  let versions: FichierVersionne[];
  try {
    versions = await acces.anciennesVersions(depot);
  } catch (erreur) {
    if (erreur instanceof CommandeIntrouvable) throw erreur;
    return [VERSIONS_ILLISIBLES];
  }
  const dejaJuges = new Set(courants.map((f) => `${f.chemin}\0${f.texte}`));
  const aJuger = versions.filter((v) => !dejaJuges.has(`${v.chemin}\0${v.texte}`));
  return controlerLesAnciennesVersions(aJuger, proscrits);
}

/**
 * Le jugement du dépôt entier, refus dans l'ordre des lectures ; lève `CommandeIntrouvable` quand une lecture n'a
 * pas pu lancer sa commande, et `DepotIllisible` quand le dossier désigné n'est pas un dépôt lisible ou n'a pas
 * d'`instance.json` lisible.
 */
export async function jugerLeDepot(
  depot: string,
  acces: AccesDuControle,
  proscrits: readonly string[],
): Promise<Refus[]> {
  const instance = await lireEtJugerLInstance(depot, acces);
  const courants = await jugerLesFichiersCourants(depot, acces, proscrits);
  const historique = await lireEtJugerLHistorique(depot, acces, proscrits);
  const anciennes = await lireEtJugerLesAnciennesVersions(depot, acces, proscrits, courants.fichiers);
  return [...instance, ...courants.refus, ...historique, ...anciennes];
}
