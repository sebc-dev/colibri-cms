/**
 * Contrôle des mises à niveau de la base (ADR-0037, I20) : une mise à niveau ne fait
 * qu'ajouter. Logique pure — reçoit le nom du fichier et son texte, ne lit rien.
 */

/** Numéro de la dernière mise à niveau portée par la première version livrée (non jugée). */
export const DERNIERE_MISE_A_NIVEAU_LIVREE = 17;

export interface Refus {
  fichier: string;
  instruction: string;
}

function finDeCommentaireDeLigne(texte: string, i: number): number {
  let j = i;
  while (j < texte.length && texte[j] !== "\n") j++;
  return j;
}

function finDeCommentaireDeBloc(texte: string, i: number): number {
  const fin = texte.indexOf("*/", i + 2);
  return fin === -1 ? texte.length : fin + 2;
}

/** `i` est l'apostrophe ouvrante ; rend l'index qui suit l'apostrophe fermante. */
function finDeChaine(texte: string, i: number): number {
  let j = i + 1;
  while (j < texte.length) {
    if (texte[j] === "'" && texte[j + 1] === "'") j += 2;
    else if (texte[j] === "'") break;
    else j++;
  }
  return j + 1;
}

/** Retire commentaires et contenu des chaînes, pour ne juger que les instructions. */
function nettoyer(texte: string): string {
  let sortie = "";
  let i = 0;
  while (i < texte.length) {
    const c = texte[i];
    const suivant = texte[i + 1];
    if (c === "-" && suivant === "-") {
      i = finDeCommentaireDeLigne(texte, i);
    } else if (c === "/" && suivant === "*") {
      i = finDeCommentaireDeBloc(texte, i);
      sortie += " ";
    } else if (c === "'") {
      i = finDeChaine(texte, i);
      sortie += "''";
    } else {
      sortie += c;
      i++;
    }
  }
  return sortie;
}

const MOTS_DE_CONTRAINTE = new Set(["constraint", "primary", "foreign", "unique", "check"]);

function motifRefuse(instruction: string): boolean {
  if (/\bdrop\s+(table|column)\b/i.test(instruction)) return true;
  if (/\brename\b/i.test(instruction)) return true;
  if (/\bdelete\s+from\b/i.test(instruction)) return true;
  const mots = instruction.split(" ");
  const mot = (k: number): string | undefined => mots.at(k)?.toLowerCase();
  if (mot(0) === "alter" && mot(1) === "table" && mot(3) === "drop") return true;
  if (mot(0) === "alter" && mot(1) === "table" && mot(3) === "add") {
    const k = mot(4) === "column" ? 5 : 4;
    const nom = mot(k);
    const definition = mots.slice(k + 1).join(" ");
    if (
      nom !== undefined &&
      !MOTS_DE_CONTRAINTE.has(nom) &&
      /\bnot\s+null\b/i.test(definition) &&
      !/\bdefault\b/i.test(definition)
    ) {
      return true;
    }
  }
  return false;
}

export function controlerUneMiseANiveau(fichier: string, texte: string): Refus[] {
  const numero = /^(\d+)/.exec(fichier);
  if (numero && Number(numero[1]) <= DERNIERE_MISE_A_NIVEAU_LIVREE) return [];
  const refus: Refus[] = [];
  for (const brut of nettoyer(texte).split(";")) {
    const instruction = brut.replace(/\s+/g, " ").trim();
    if (instruction !== "" && motifRefuse(instruction)) refus.push({ fichier, instruction });
  }
  return refus;
}
