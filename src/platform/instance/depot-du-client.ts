/**
 * Logique décidable de la préparation du dépôt du client (geste `depot` de
 * `scripts/livraison.mjs`, ADR-0034, ADR-0035, I9). Pure : ne lit ni ne
 * n'écrit rien, ne lance aucun processus ; l'enveloppe fournit les faits.
 */

/**
 * Ce qui n'entre jamais dans le dépôt du client : l'automatisation de la
 * forge (la publication n'y écrit jamais, I9 et ADR-0025), puis l'outillage
 * et les documents de travail de l'intégrateur, qui portent ses identifiants.
 */
export const EXCLUSIONS_DU_DEPOT: readonly string[] = [
  '.github',
  '.claude',
  'openspec',
  'docs',
  'recette',
  'CLAUDE.md',
];

/** Vrai si le chemin (relatif à la racine du produit) est l'une des exclusions ou s'y trouve. */
export function estExclu(chemin: string): boolean {
  const propre = chemin.replace(/^\.\//, '');
  return EXCLUSIONS_DU_DEPOT.some((exclu) => propre === exclu || propre.startsWith(`${exclu}/`));
}

/** Les chemins que `git archive` ne doit pas extraire, en pathspec d'exclusion. */
export function specificationsDExclusion(): string[] {
  return EXCLUSIONS_DU_DEPOT.map((exclu) => `:(exclude)${exclu}`);
}

export interface EtatDuDepot {
  /** Le dépôt porte déjà au moins un commit (il a déjà été préparé). */
  readonly aDejaUnCommit: boolean;
  /** La branche des images existe déjà (en local ou sur l'origine). */
  readonly brancheDesImagesPosee: boolean;
}

export interface DecisionDeRemplissage {
  /** `depart` : poser le contenu de départ ; `garder` : le contenu du dépôt reste tel quel. */
  readonly contenu: 'depart' | 'garder';
  /** `amorcer` : créer la branche des images ; `laisser` : ne pas y toucher. */
  readonly images: 'amorcer' | 'laisser';
}

/**
 * Premier remplissage ou rejeu. Le contenu de départ n'est posé que sur un
 * dépôt sans commit ; la branche des images n'est amorcée qu'une fois, ensuite
 * c'est la publication qui l'écrit.
 */
export function decider(etat: EtatDuDepot): DecisionDeRemplissage {
  return {
    contenu: etat.aDejaUnCommit ? 'garder' : 'depart',
    images: etat.brancheDesImagesPosee ? 'laisser' : 'amorcer',
  };
}

/**
 * Identité neutre des enregistrements de livraison : ni le nom ni l'adresse de
 * l'intégrateur n'entrent dans l'historique du dépôt du client. Le domaine
 * `.invalid` est réservé (RFC 2606) : l'adresse ne désigne personne.
 */
export const IDENTITE_DE_LIVRAISON = {
  nom: 'Livraison ColibriCMS',
  adresse: 'livraison@colibri.invalid',
} as const;

const EXTENSIONS_D_IMAGE = ['png', 'jpg', 'jpeg', 'webp'];

export interface ImagesRetenues {
  /** Chemins (dans la branche des images) des octets à reprendre. */
  readonly retenues: string[];
  /** Identités des images désignées dont aucun octet n'existe dans la source. */
  readonly manquantes: string[];
}

/**
 * Les images que le contenu de départ désigne : pour chaque identité de fiche,
 * le fichier `medias/<id>.<extension>` de la source. Les variantes
 * (`medias/variantes/…`) ne sont jamais reprises : la construction les produit.
 */
export function choisirLesImages(identites: readonly string[], cheminsDeLaSource: readonly string[]): ImagesRetenues {
  const retenues: string[] = [];
  const manquantes: string[] = [];
  for (const id of new Set(identites)) {
    const trouve = EXTENSIONS_D_IMAGE.map((extension) => `medias/${id}.${extension}`).find((chemin) =>
      cheminsDeLaSource.includes(chemin),
    );
    if (trouve === undefined) manquantes.push(id);
    else retenues.push(trouve);
  }
  return { retenues, manquantes };
}

/** L'identité d'une fiche d'image (`content/medias/<id>.json`), lue sur son texte ; `null` si elle n'en porte pas. */
export function identiteDeLaFiche(texte: string): string | null {
  try {
    const brut: unknown = JSON.parse(texte);
    if (typeof brut !== 'object' || brut === null) return null;
    const { id } = brut as Record<string, unknown>;
    return typeof id === 'string' && id.trim() !== '' ? id : null;
  } catch {
    return null;
  }
}

/** Forme admise d'un nom de version lu dans le dépôt : étiquette bornée, sans tiret en tête (jamais une option de git). */
const FORME_D_ETIQUETTE = /^[A-Za-z0-9][A-Za-z0-9._+/-]{0,63}$/;

/**
 * Le nom de version que porte le fichier `VERSION` (une ligne) ; `null` si le texte n'a pas la forme d'une
 * étiquette. Le contenu du dépôt n'est pas maîtrisé : rien d'autre n'est jamais passé à git.
 */
export function lireLeNomDeVersion(texte: string): string | null {
  const nom = texte.replace(/\r?\n$/, '');
  return FORME_D_ETIQUETTE.test(nom) ? nom : null;
}

/** Le texte entier, chaque caractère de contrôle remplacé : il ne pilote pas le terminal qui l'affiche. */
function sansCaractereDeControle(texte: string): string {
  let propre = '';
  for (const caractere of texte) {
    const code = caractere.codePointAt(0) ?? 0;
    const controle = code < 0x20 || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029;
    propre += controle ? '?' : caractere;
  }
  return propre;
}

/** Rend un contenu non maîtrisé sans danger dans un message : caractères de contrôle remplacés, longueur bornée. */
export function neutraliserPourUnMessage(texte: string): string {
  const propre = sansCaractereDeControle(texte);
  return propre.length > 64 ? `${propre.slice(0, 64)}…` : propre;
}

/** Borne d'une raison d'échec : celle d'un index verrouillé reste entière jusqu'à un chemin de dépôt de 244 caractères. */
const BORNE_D_UNE_RAISON = 300;

/**
 * La raison que porte le texte d'une erreur : sa première ligne, sans danger dans un message ; vide s'il ne dit rien.
 * Trop longue, elle est coupée au milieu : git et le disque y citent un chemin, puis disent souvent la cause en dernier.
 */
export function raisonDUneErreur(texte: string): string {
  const raison = sansCaractereDeControle((texte.split('\n')[0] ?? '').trim());
  if (raison.length <= BORNE_D_UNE_RAISON) return raison;
  return `${raison.slice(0, BORNE_D_UNE_RAISON / 2)}…${raison.slice(-BORNE_D_UNE_RAISON / 2)}`;
}

/** Un chemin tapé sur le poste, sans danger dans un message ; jamais coupé, pour rester copiable. */
export function cheminPourUnMessage(chemin: string): string {
  return sansCaractereDeControle(chemin);
}

/** La raison de l'échec d'une commande ; une commande absente du poste est dite comme telle. */
export function raisonDUneCommande(commande: string, sortie: { readonly stderr: string; readonly introuvable?: boolean }): string {
  if (sortie.introuvable === true) return `la commande « ${commande} » est introuvable sur ce poste`;
  return raisonDUneErreur(sortie.stderr);
}

export type TeteDeLOrigine =
  | { readonly etat: 'absente' }
  | { readonly etat: 'identique' }
  | { readonly etat: 'en-retard'; readonly enregistrement: string };

/**
 * Compare la tête de `main` rendue par `git ls-remote --heads origin main` à celle du clone. Une origine
 * sans `main` (dépôt vide) n'est pas concernée ; un enregistrement rendu qui n'est pas celui du clone
 * le met en retard. Une réponse qui n'a pas la forme d'un enregistrement n'est jamais prise pour « à jour ».
 */
export function jugerLaTeteDeLOrigine(sortie: string, tete: string): TeteDeLOrigine | null {
  const lignes = sortie.split('\n').filter((ligne) => ligne.trim() !== '');
  if (lignes.length === 0) return { etat: 'absente' };
  const ligne = lignes.find((l) => l.split(/\s+/)[1] === 'refs/heads/main');
  const enregistrement = ligne?.split(/\s+/)[0] ?? '';
  if (!/^[0-9a-f]{40}$/.test(enregistrement)) return null;
  return enregistrement === tete ? { etat: 'identique' } : { etat: 'en-retard', enregistrement };
}

/**
 * Ce qui reste, ou peut-être reste, de l'amorce après son ménage, avec la raison de l'échec du retrait (vide quand rien
 * ne l'a dite). `verifie` : vrai quand le reste a été constaté, faux quand la lecture qui devait le constater a échoué.
 */
export interface Reste {
  readonly raison: string;
  readonly verifie: boolean;
}

/** L'enregistrement principal est posé, mais l'arbre de travail des images, ou leur branche, est resté. */
export interface MenageAFinir {
  readonly etat: 'menage-a-finir';
  readonly cible: string;
  readonly arbre?: Reste & { readonly chemin: string };
  readonly branche?: Reste;
}

/** Ce qu'un arrêt laisse du dépôt du client. */
export type EtatLaisse =
  | { readonly etat: 'non-modifie' }
  | { readonly etat: 'remis' }
  | { readonly etat: 'principal-pose' }
  | MenageAFinir
  | { readonly etat: 'reste-modifie'; readonly cible: string; readonly aDejaUnCommit: boolean; readonly raison?: string };

/** Un chemin tel qu'on peut le coller dans une commande : entre apostrophes dès qu'il n'est pas sans surprise. */
function cheminPourUneCommande(chemin: string): string {
  if (/^[A-Za-z0-9_./-]+$/.test(chemin)) return chemin;
  const protege = chemin.replaceAll("'", String.raw`'\''`);
  return `'${protege}'`;
}

function entreParentheses(raison: string | undefined): string {
  return raison ? ` (${raison})` : '';
}

/** Un reste constaté est dit resté ; sans lecture, il est seulement dit peut-être resté. */
function direLeReste({ verifie, raison }: Reste, constate: string, suppose: string): string {
  const dit = verifie ? constate : `${suppose}, cela n'a pas pu être vérifié`;
  return `${dit}${entreParentheses(raison)}`;
}

/** Ce qui est resté de l'amorce, puis la commande qui le retire : elle finit le message pour être collée telle quelle. */
function direLeMenageAFinir({ cible, arbre, branche }: MenageAFinir): string {
  const depot = `git -C ${cheminPourUneCommande(cible)}`;
  const restes: string[] = [];
  const retraits: string[] = [];
  // L'arbre d'abord : git refuse de retirer une branche qu'un arbre de travail porte encore.
  if (arbre) {
    restes.push(direLeReste(arbre, "l'arbre de travail temporaire est resté", "l'arbre de travail temporaire est peut-être resté"));
    retraits.push(`${depot} worktree remove --force ${cheminPourUneCommande(arbre.chemin)}`);
  }
  if (branche) {
    restes.push(direLeReste(branche, 'la branche des images est restée', 'la branche des images est peut-être restée'));
    retraits.push(`${depot} branch -D media`);
  }
  return `Le commit principal est fait, mais ${restes.join(' et ')}. Rejouer ensuite la même commande amorcera la branche des images ; avant de rejouer, lancez : ${retraits.join(' ; ')}`;
}

/** La fin du message d'un arrêt : l'état du dépôt, et de quoi le remettre quand il est resté modifié. */
export function direLEtatDuDepot(laisse: EtatLaisse): string {
  if (laisse.etat === 'non-modifie') return "Le dépôt n'a pas été modifié.";
  if (laisse.etat === 'remis') return "Le dépôt a été remis dans son état d'avant.";
  if (laisse.etat === 'principal-pose') return 'Le commit principal est fait ; rejouer la même commande amorcera la branche des images.';
  if (laisse.etat === 'menage-a-finir') return direLeMenageAFinir(laisse);
  const cible = cheminPourUneCommande(laisse.cible);
  const remede = laisse.aDejaUnCommit
    ? `lancez : git -C ${cible} reset --hard HEAD && git -C ${cible} clean -fd`
    : `lancez : git -C ${cible} read-tree --empty && git -C ${cible} clean -ffdx`;
  return `Le dépôt est resté modifié${entreParentheses(laisse.raison)}. Pour le remettre dans son état d'avant, ${remede}`;
}
