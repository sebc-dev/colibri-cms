/**
 * Enveloppe d'accès à la plateforme de l'outil de livraison (ADR-0034, ADR-0035).
 * Tout geste qui agit sur la plateforme passe par `lancerSurLeCompte` : le compte
 * visé vient uniquement de `compteCloudflare` dans le fichier d'instance, transmis
 * à wrangler par CLOUDFLARE_ACCOUNT_ID. L'exécuteur est reçu en paramètre.
 */
import { fichierDInstanceNonLu } from './depot-illisible.ts';
import { lireLeFichierDInstance } from './fichier-d-instance.ts';
import { jugerLePremierSemis } from '../auth/premier-semis.ts';

export const NOM_DE_LA_BASE = 'colibri';

/** Nom du Worker du site dans le compte du client (le `name` de wrangler.astro.jsonc). */
export const NOM_DU_WORKER = 'colibri-cms';

export interface SortieDeCommande {
  code: number;
  stdout: string;
  stderr: string;
  /** Posé quand la commande n'a pas pu être lancée faute d'être trouvée sur le poste. */
  introuvable?: boolean;
}

/** Message d'une commande introuvable ; pour wrangler, l'invitation à installer les dépendances du produit. */
export function messageDeCommandeIntrouvable(commande: string): string {
  const base = `La commande « ${commande} » est introuvable sur ce poste`;
  return commande === 'wrangler'
    ? `${base} ; jouer \`npm ci\` dans le clone du produit, puis relancer.`
    : `${base} ; l'installer, puis relancer.`;
}

/** L'arrêt d'un geste dont une commande manque sur le poste ; la phrase propre au geste s'y ajoute. */
export class CommandeIntrouvable extends Error {
  readonly commande: string;

  constructor(commande: string) {
    super(messageDeCommandeIntrouvable(commande));
    this.commande = commande;
  }
}

/** Le même lanceur, où une commande absente du poste lève : elle n'est jamais jugée comme un échec. */
export function signalerLesCommandesAbsentes<Reste extends unknown[], Sortie extends SortieDeCommande>(
  executer: (commande: string, ...reste: Reste) => Promise<Sortie>,
): (commande: string, ...reste: Reste) => Promise<Sortie> {
  return async (commande, ...reste) => {
    const sortie = await executer(commande, ...reste);
    if (sortie.introuvable === true) throw new CommandeIntrouvable(commande);
    return sortie;
  };
}

export type Executeur = (
  commande: string,
  args: string[],
  env: Record<string, string | undefined>,
) => Promise<SortieDeCommande>;

export type Lecteur = (chemin: string, encodage: 'utf8') => unknown;

export interface Resultat {
  code: number;
  message: string;
}

type Lancement =
  | { ok: true; sortie: SortieDeCommande; compte: string }
  | { ok: false; resultat: Resultat };

/** Le texte d'`instance.json`, ou le refus qui dit pourquoi il ne se lit pas ; une erreur étrangère au disque lève. */
async function lireLeTexteDInstance(depot: string, lire: Lecteur): Promise<{ texte: string } | { refus: Resultat }> {
  try {
    return { texte: String(await lire(`${depot}/instance.json`, 'utf8')) };
  } catch (erreur) {
    const nonLu = fichierDInstanceNonLu(depot, erreur);
    if (nonLu === null) throw erreur;
    return { refus: { code: 1, message: `${nonLu.message} Rien n'a été écrit.` } };
  }
}

async function lancerSurLeCompte(
  depot: string,
  lire: Lecteur,
  executer: Executeur,
  args: string[],
): Promise<Lancement> {
  const lu = await lireLeTexteDInstance(depot, lire);
  if ('refus' in lu) return { ok: false, resultat: lu.refus };
  const { texte } = lu;
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { ok: false, resultat: { code: 1, message: "instance.json : le fichier n'est pas du JSON lisible." } };
  }
  const present =
    typeof brut === 'object' && brut !== null && (brut as Record<string, unknown>).compteCloudflare;
  if (present === undefined || present === null || present === false) {
    return {
      ok: false,
      resultat: { code: 1, message: 'instance.json : le champ compteCloudflare est manquant.' },
    };
  }
  let compte: string | null;
  try {
    compte = lireLeFichierDInstance(texte).compteCloudflare;
  } catch (erreur) {
    return { ok: false, resultat: { code: 1, message: erreur instanceof Error ? erreur.message : String(erreur) } };
  }
  if (compte === null) {
    return {
      ok: false,
      resultat: { code: 1, message: 'instance.json : le champ compteCloudflare est manquant.' },
    };
  }
  const sortie = await executer('wrangler', args, { CLOUDFLARE_ACCOUNT_ID: compte });
  if (sortie.introuvable === true) {
    const message = `${messageDeCommandeIntrouvable('wrangler')} Rien n'a été écrit.`;
    return { ok: false, resultat: { code: 1, message } };
  }
  if (sortie.code !== 0) {
    const detail = (sortie.stderr || sortie.stdout).trim();
    return {
      ok: false,
      resultat: {
        code: 1,
        message: `La connexion n'a pas accès au compte ${compte} ; rien n'a été écrit. Détail : ${detail}`,
      },
    };
  }
  return { ok: true, sortie, compte };
}

export async function creerLaBase(depot: string, lire: Lecteur, executer: Executeur): Promise<Resultat> {
  const liste = await lancerSurLeCompte(depot, lire, executer, ['d1', 'list', '--json']);
  if (!liste.ok) return liste.resultat;
  let bases: unknown;
  try {
    bases = JSON.parse(liste.sortie.stdout);
  } catch {
    return { code: 1, message: 'La liste des bases rendue par la plateforme est illisible ; rien n’a été écrit.' };
  }
  if (!Array.isArray(bases)) {
    return { code: 1, message: 'La liste des bases rendue par la plateforme est illisible ; rien n’a été écrit.' };
  }
  const existe =
    bases.some((b) => typeof b === 'object' && b !== null && (b as { name?: unknown }).name === NOM_DE_LA_BASE);
  if (existe) return { code: 0, message: `La base ${NOM_DE_LA_BASE} existe déjà dans ce compte ; rien n'a été créé.` };

  const creation = await lancerSurLeCompte(depot, lire, executer, ['d1', 'create', NOM_DE_LA_BASE]);
  if (!creation.ok) return creation.resultat;
  return { code: 0, message: `La base ${NOM_DE_LA_BASE} a été créée dans le compte ${creation.compte}.` };
}

function apostropheSql(valeur: string): string {
  return `'${valeur.replaceAll("'", "''")}'`;
}

/** Lecture stricte de la sortie wrangler : toute forme non reconnue rend `null`. */
function lireLesAdresses(stdout: string): { adresse: string }[] | null {
  let brut: unknown;
  try {
    brut = JSON.parse(stdout);
  } catch {
    return null;
  }
  if (!Array.isArray(brut) || brut.length === 0) return null;
  const lignes: { adresse: string }[] = [];
  for (const bloc of brut as unknown[]) {
    if (typeof bloc !== 'object' || bloc === null) return null;
    const { success, results } = bloc as { success?: unknown; results?: unknown };
    if (success === false || !Array.isArray(results)) return null;
    for (const ligne of results as unknown[]) {
      if (typeof ligne !== 'object' || ligne === null) return null;
      const valeur = (ligne as { adresse?: unknown }).adresse;
      if (typeof valeur !== 'string') return null;
      lignes.push({ adresse: valeur });
    }
  }
  return lignes;
}

/** Geste `semer` : lit la table, juge, n'écrit que si l'adresse est « à inscrire ». */
export async function semerLaPremiereAdresse(
  depot: string,
  adresse: string,
  lire: Lecteur,
  executer: Executeur,
): Promise<Resultat> {
  // La forme se juge d'abord : une adresse mal formée n'atteint jamais la plateforme.
  const prealable = jugerLePremierSemis(adresse, []);
  if (prealable.verdict === 'adresse-mal-formee') {
    return { code: 1, message: "Cette adresse n'est pas bien formée ; rien n'a été écrit." };
  }
  const base = ['d1', 'execute', NOM_DE_LA_BASE, '--remote', '--json'];
  const lecture = await lancerSurLeCompte(depot, lire, executer, [
    ...base,
    '--command',
    'select adresse from adresses_autorisees',
  ]);
  if (!lecture.ok) return lecture.resultat;
  const lignes = lireLesAdresses(lecture.sortie.stdout);
  if (lignes === null) {
    return { code: 1, message: 'La liste des adresses rendue par la plateforme est illisible ; rien n’a été écrit.' };
  }
  const jugement = jugerLePremierSemis(adresse, lignes);
  switch (jugement.verdict) {
    case 'adresse-mal-formee':
      return { code: 1, message: "Cette adresse n'est pas bien formée ; rien n'a été écrit." };
    case 'autre-adresse-en-place':
      return { code: 1, message: "Une autre adresse est déjà autorisée sur cette instance ; rien n'a été écrit." };
    case 'deja-en-place':
      return { code: 0, message: 'Cette adresse est déjà l’adresse autorisée ; rien n’a été écrit.' };
    case 'a-inscrire': {
      const ecriture = await lancerSurLeCompte(depot, lire, executer, [
        ...base,
        '--command',
        `insert into adresses_autorisees (adresse) values (${apostropheSql(jugement.adresse)})`,
      ]);
      if (!ecriture.ok) return ecriture.resultat;
      return { code: 0, message: `L'adresse ${jugement.adresse} est maintenant l'adresse autorisée.` };
    }
  }
}
