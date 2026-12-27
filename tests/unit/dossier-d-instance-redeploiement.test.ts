/**
 * Ticket 02 du change 025 — Le dossier dit comment remettre le site en ligne, et où trouver la
 * procédure de reconstruction (openspec/changes/025-dossier-d-instance/tickets/02-*.md).
 *
 * Le test lit les vrais textes du modèle de dossier, comme `procedure-de-reconstruction.test.ts`.
 */
import { describe, it, expect } from 'vitest';

const REDEPLOIEMENT = import.meta.glob<string>('/docs/dossier-d-instance/redeploiement.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const RECONSTRUCTION = import.meta.glob<string>('/docs/dossier-d-instance/reconstruction.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Les identifiants de l'intégrateur, recomposés pour que ce fichier ne les porte pas en clair. */
const IDENTIFIANTS_INTEGRATEUR = [['isom', 'etria'].join(''), ['sebc', '-dev'].join(''), ['sebc', '.dev'].join('')];

function redeploiement(): string {
  const texte = Object.values(REDEPLOIEMENT).join('');
  expect(texte, 'docs/dossier-d-instance/redeploiement.md absent : la procédure reste à écrire').not.toBe('');
  return texte;
}

function reconstruction(): string {
  const texte = Object.values(RECONSTRUCTION).join('');
  expect(texte, 'docs/dossier-d-instance/reconstruction.md absent : la partie reste à écrire').not.toBe('');
  return texte;
}

/** Le texte d'une section : de son titre au titre suivant de même rang ou de rang supérieur. */
function section(texte: string, debutDuTitre: string): string {
  const lignes = texte.split('\n');
  const debut = lignes.findIndex((ligne) => ligne.startsWith(debutDuTitre));
  expect(debut, `titre « ${debutDuTitre} » introuvable dans la procédure`).toBeGreaterThanOrEqual(0);
  const rang = debutDuTitre.indexOf(' ');
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex((ligne) => /^#{1,6} /.test(ligne) && ligne.indexOf(' ') <= rang);
  return (fin === -1 ? suite : suite.slice(0, fin)).join('\n');
}

describe('la procédure « Remettre le site en ligne »', () => {
  it("SC-02a — chaque geste ne demande que le compte de la plateforme du client, son dépôt et des outils nommés", () => {
    const texte = redeploiement();

    expect(texte).toMatch(/^#\s+Remettre le site en ligne\s*$/m);
    expect(texte).toMatch(/plateforme/i);
    expect(texte).toMatch(/dépôt/i);
    // Les outils sont nommés.
    expect(texte).toMatch(/\bbase\b/);
    expect(texte).toMatch(/\bsemer\b/);
    expect(texte).toMatch(/\bnpm\b|\bgit\b/);
    // La clé des adresses est nommée par sa seule permission, celle du compte du client.
    expect(texte).toContain('Email Routing Addresses');
    // Aucun geste ne demande l'intégrateur, ses comptes, ni le texte de livraison que le tiers n'a pas.
    expect(texte).not.toMatch(/intégrateur/i);
    for (const identifiant of IDENTIFIANTS_INTEGRATEUR) {
      expect(texte.toLowerCase()).not.toContain(identifiant);
    }
    expect(texte).not.toMatch(/livraison\.md/);
    // Trois situations, dont la troisième n'a pas été rejouée par un tiers.
    expect(texte).toMatch(/rejou/i);
    expect(texte).toMatch(/tiers/i);
  });

  it("SC-02b — dit à quoi se reconnaît une clé refusée, son retrait après un an sans usage, et comment en poser une neuve", () => {
    const texte = redeploiement();

    expect(texte).toContain('Prévenez la personne qui s\'occupe de votre site');
    expect(texte).toContain('[publication] dépôt non abouti');
    expect(texte).toContain('acces-refuse');
    expect(texte).toMatch(/un an/i);
    expect(texte).toMatch(/sans usage/i);
    expect(texte).toMatch(/neuve|nouvelle clé/i);
    expect(texte).toMatch(/session/i);

    // « Comment en poser une neuve » se lit dans sa seule sous-section : un mot d'une autre situation ne suffit pas.
    const poser = section(texte, '### Poser une clé neuve');
    expect(poser).toContain('session du client');
    expect(poser).toContain('JETON_DEPOT');
    // Des gestes numérotés, du premier au dernier.
    expect(poser).toMatch(/^1\. /m);
    expect(poser).toMatch(/^4\. /m);
  });

  it("SC-02c — dit qu'une base refaite perd brouillons, demandes et adresse autorisée, et que le dépôt garde le publié et les images", () => {
    const texte = redeploiement();

    expect(texte).toMatch(/brouillons/i);
    expect(texte).toMatch(/demandes/i);
    expect(texte).toMatch(/adresse autorisée/i);
    expect(texte).toMatch(/perd|perdu|perdent|disparai/i);
    expect(texte).toMatch(/contenu publié/i);
    expect(texte).toMatch(/images/i);
    expect(texte).toMatch(/gardé|garde[nt]?\b|conserv/i);

    // La perte se lit dans la seule situation 3, et chaque phrase lie le verbe à ses objets.
    const situation3 = section(texte, '## Situation 3');
    expect(situation3).toMatch(/base refaite perd[^.]*brouillons[^.]*demandes[^.]*adresse autorisée/);
    expect(situation3).toMatch(/perd[^.]*code de secours/);
    expect(situation3).toMatch(/contenu publié[^.]*images[^.]*gardés par le dépôt/);
  });
});

describe('la partie « reconstruction » du dossier', () => {
  it("SC-02d — nomme RECONSTRUIRE.md à la racine du dépôt du client et ne redonne aucun de ses gestes", () => {
    const texte = reconstruction();

    expect(texte).toContain('RECONSTRUIRE.md');
    expect(texte).toMatch(/racine/i);
    expect(texte).toMatch(/dépôt/i);
    // Aucun bloc de commande, aucune des commandes de la procédure.
    expect(texte).not.toContain('```');
    for (const geste of ['git clone', 'npm ci', 'npm run reconstruire', 'npm exec', 'serve@']) {
      expect(texte, `le geste « ${geste} » ne doit exister que dans RECONSTRUIRE.md`).not.toContain(geste);
    }
  });
});
