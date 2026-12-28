/**
 * Ticket 07 du change 025 — Le dossier ne demande aucun lieu de rangement
 * (openspec/changes/025-dossier-d-instance/tickets/07-*.md).
 *
 * Le test lit les vrais textes (`docs/dossier-d-instance/`, `docs/livraison.md`).
 */
import { describe, it, expect } from 'vitest';

const DOSSIER = import.meta.glob<string>('/docs/dossier-d-instance/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const LIVRAISONS = import.meta.glob<string>('/docs/livraison.md', { query: '?raw', import: 'default', eager: true });

/** Les quatre parties du modèle qui sont des procédures. */
const PROCEDURES = ['redeploiement.md', 'publication.md', 'reconstruction.md', 'reetablissement.md'];

function partie(nom: string): string {
  const texte = DOSSIER[`/docs/dossier-d-instance/${nom}`] ?? '';
  expect(texte, `docs/dossier-d-instance/${nom} absent`).not.toBe('');
  return texte;
}

/** Le texte remis à plat : un retour à la ligne de repli ne coupe plus une phrase. */
function aPlat(texte: string): string {
  return texte.replace(/\s+/g, ' ');
}

/** Les phrases du texte ; un titre, un point de liste ou une ligne de tableau ne se colle pas au voisin. */
function phrases(texte: string): string[] {
  const blocs = [''];
  for (const ligne of texte.split('\n')) {
    const debut = ligne.trimStart();
    if (debut === '' || /^(?:[-*|#]|\d\.) /.test(debut)) blocs.push(debut);
    else blocs.push(`${blocs.pop() ?? ''} ${debut}`);
  }
  return blocs.flatMap((bloc) => aPlat(bloc).split(/(?<=[.!?])\s+/));
}

/** Le texte d'une section : de son titre au titre suivant de même rang ou de rang supérieur. */
function section(texte: string, debutDuTitre: string): string {
  const lignes = texte.split('\n');
  const debut = lignes.findIndex((ligne) => ligne.startsWith(debutDuTitre));
  expect(debut, `titre « ${debutDuTitre} » introuvable`).toBeGreaterThanOrEqual(0);
  const rang = debutDuTitre.indexOf(' ');
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex((ligne) => /^#{1,6} /.test(ligne) && ligne.indexOf(' ') <= rang);
  return (fin === -1 ? suite : suite.slice(0, fin)).join('\n');
}

/** Ce que la fiche fait remplir : les lignes à blanc et les lignes de tableau. */
function lignesARemplir(fiche: string): string[] {
  return fiche.split('\n').filter((ligne) => ligne.startsWith('|') || ligne.includes('___'));
}

describe('la fiche à remplir', () => {
  it('SC-07a — ne demande ni valeur ni lieu de rangement d’aucune clé, mot de passe ou code de secours, et dit que ce rangement appartient au client', () => {
    const fiche = partie('fiche-d-instance.md');

    // Aucune case ni ligne à blanc ne porte sur un accès ou sur son rangement.
    const acces = /rang|lieu|gardé|clé|mot de passe|code|JETON_|COLIBRI_|EXPEDITEUR_|\bDB\b|\bASSETS\b/i;
    expect(lignesARemplir(fiche).filter((ligne) => acces.test(ligne))).toEqual([]);
    const titres = fiche.split('\n').filter((ligne) => ligne.startsWith('##'));
    expect(titres.filter((titre) => /rangement|code de secours|lieu/i.test(titre))).toEqual([]);
    expect(fiche).not.toMatch(/porte des lieux/i);

    const dit = phrases(fiche).find((p) => /ne demande/i.test(p) && /lieu de rangement/i.test(p));
    expect(dit, 'aucune phrase de la fiche ne dit qu’elle ne demande aucun lieu de rangement').toBeDefined();
    expect(dit).toMatch(/valeur/i);
    expect(dit).toMatch(/client/i);
    expect(dit).toMatch(/mots? de passe/i);
    expect(dit).toMatch(/clés/i);
    expect(dit).toMatch(/code de secours/i);
    expect(dit).toMatch(/comme (il|elle) l['’]entend|appartient au client|relève du client/i);
    // Le code de secours n'est nommé nulle part ailleurs.
    expect(aPlat(fiche).match(/code de secours/gi)).toHaveLength(1);
  });

  it('SC-07a — la présentation du dossier n’annonce plus de clés ni de lieux de rangement dans la fiche', () => {
    const presentation = aPlat(partie('README.md'));

    expect(presentation).not.toMatch(/leurs lieux de rangement/i);
    expect(presentation).not.toMatch(/des lieux, jamais des valeurs/i);
    expect(presentation).toMatch(/adresse du site/i);
    expect(presentation).toMatch(/ni (de )?valeurs?[^.]*ni (de )?lieux? de rangement/i);
  });

  it('SC-07b — demande l’adresse du site et dit que l’administration s’ouvre à cette adresse suivie de /admin', () => {
    const fiche = partie('fiche-d-instance.md');

    const demande = lignesARemplir(fiche).find((ligne) => /adresse du site/i.test(ligne));
    expect(demande, 'aucune ligne à remplir pour l’adresse du site').toBeDefined();
    expect(aPlat(fiche)).toMatch(/administration s['’]ouvre à cette adresse suivie de `\/admin`/i);
  });
});

describe('les procédures du modèle de dossier', () => {
  it('SC-07c — aucune ne demande de ranger une clé ou un code à un lieu que la fiche désignerait', () => {
    // Une phrase qui nomme la fiche ne parle ni de rangement, ni de lieu, ni de code.
    const renvois = PROCEDURES.flatMap((nom) =>
      phrases(partie(nom))
        .filter((p) => /\bfiche\b/i.test(p) && /rang|\blieu\b|endroit|clé|\bcode\b/i.test(p))
        .map((p) => `${nom} : ${p}`),
    );
    expect(renvois).toEqual([]);

    const redeploiement = partie('redeploiement.md');
    // La clé neuve, posée dans la plateforme, n'est gardée nulle part ailleurs.
    expect(aPlat(section(redeploiement, '### Poser une clé neuve'))).toMatch(/nulle part ailleurs/i);
    // Le nouveau code de secours se range où l'éditrice l'entend.
    const librement = /rang[^.]*(où|comme) elle (l['’]entend|le souhaite|le veut)|rang[^.]*lieu qu['’]elle choisit/i;
    expect(aPlat(section(redeploiement, '## Situation 3'))).toMatch(librement);
    const reetablissement = partie('reetablissement.md');
    expect(aPlat(section(reetablissement, '## Les gestes'))).toMatch(librement);
  });
});

describe('la procédure de livraison', () => {
  it('SC-07d — jusqu’à son dernier geste, fait remplir la fiche avec le client puis lui remettre le dossier, qu’il garde dans un espace à lui', () => {
    const texte = Object.values(LIVRAISONS).join('');
    const geste = aPlat(section(texte, '### 6.'));

    const remplir = geste.search(/remplir avec le client la fiche d['’]instance/i);
    const remettre = geste.search(/remettre le dossier au client/i);
    const retirer = geste.search(/retirer le dossier rempli/i);
    expect(remplir, 'la fiche n’est pas remplie avec le client').toBeGreaterThanOrEqual(0);
    expect(remettre).toBeGreaterThan(remplir);
    expect(retirer).toBeGreaterThan(remettre);

    const fin = geste.slice(remplir);
    expect(fin).toMatch(/remettre le dossier au client[^.;]*garde[^.;]*espace (à lui|qui lui appartient)/i);
    // La livraison ne fait inscrire ni lieu de rangement des accès, ni l'endroit où le dossier est gardé.
    expect(fin).not.toMatch(/lieux? de rangement/i);
    expect(fin).not.toMatch(/inscri(re|t|vez)[^.]*(lieu|espace|fiche)/i);
  });
});
