/**
 * Ticket 01 du change 025 — La fiche d'instance recense les comptes et les rangements, et la livraison
 * remet le dossier au client (openspec/changes/025-dossier-d-instance/tickets/01-*.md).
 *
 * Le test lit les vrais textes (`docs/dossier-d-instance/fiche-d-instance.md`, `docs/livraison.md`) et la
 * liste des clés que l'inventaire de livraison déclare (`ENTREES_DECLAREES`) : aucune copie de cette liste
 * n'est tenue ici.
 */
import { describe, it, expect } from 'vitest';
import { ENTREES_DECLAREES } from '../../src/platform/instance/inventaire.ts';

const TEXTES = import.meta.glob<string>('/docs/dossier-d-instance/fiche-d-instance.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const LIVRAISONS = import.meta.glob<string>('/docs/livraison.md', { query: '?raw', import: 'default', eager: true });

function fiche(): string {
  const texte = Object.values(TEXTES).join('');
  expect(texte, 'docs/dossier-d-instance/fiche-d-instance.md absent : la fiche reste à écrire').not.toBe('');
  return texte;
}

function livraison(): string {
  return Object.values(LIVRAISONS).join('');
}

/** Les lignes de la fiche qui mentionnent le motif (insensible à la casse). */
function lignesAvec(texte: string, motif: RegExp): string[] {
  return texte.split('\n').filter((l) => motif.test(l));
}

/** La section « Les gestes » de la livraison, du geste d'inventaire jusqu'à la fin des gestes. */
function gesteFinal(): string {
  const texte = livraison();
  const debut = texte.search(/^### 6\./m);
  expect(debut, "geste 6 (inventaire) absent de docs/livraison.md").toBeGreaterThanOrEqual(0);
  const fin = texte.search(/^## Passer à une nouvelle version/m);
  expect(fin, 'section « Passer à une nouvelle version » introuvable').toBeGreaterThan(debut);
  return texte.slice(debut, fin);
}

describe('la fiche d\'instance', () => {
  it("SC-01a — demande, pour la plateforme, le dépôt, le nom de domaine et la boîte de l'adresse autorisée, le nom au titre duquel chaque compte est ouvert", () => {
    const texte = fiche();

    expect(texte).toMatch(/au nom de|au titre de|ouvert au nom/i);
    for (const compte of [/plateforme/i, /dépôt/i, /nom de domaine/i, /adresse autorisée/i]) {
      const lignes = lignesAvec(texte, compte);
      expect(lignes.length, `aucune ligne de la fiche ne porte ${String(compte)}`).toBeGreaterThan(0);
    }
    const enTete = texte.split('\n').find((l) => /^\|.*(au nom de|au titre de)/i.test(l));
    expect(enTete, "aucune colonne « au nom de » dans la fiche").toBeDefined();
  });

  it("SC-01b — porte, pour chaque clé de l'inventaire, une ligne avec un lieu de rangement et aucune place pour la valeur", () => {
    const texte = fiche();

    expect(ENTREES_DECLAREES.length).toBeGreaterThan(0);
    for (const { nom } of ENTREES_DECLAREES) {
      expect(lignesAvec(texte, new RegExp(`\\b${nom}\\b`)).length, `clé ${nom} sans ligne dans la fiche`).toBeGreaterThan(0);
    }
    for (const ligne of ['mot de passe', 'registraire']) {
      expect(texte.toLowerCase(), `ligne « ${ligne} » absente`).toContain(ligne);
    }
    expect(texte).toMatch(/(où|lieu de) .*rang/i);
    // Aucune colonne « valeur » : l'en-tête d'un tableau ne la nomme pas.
    for (const entete of texte.split('\n').filter((l) => /^\|.*\|\s*$/.test(l) && /rang/i.test(l))) {
      expect(entete, `colonne de valeur dans : ${entete}`).not.toMatch(/\|\s*valeur\s*\|/i);
    }
    expect(texte).toMatch(/jamais (de )?valeur|aucune valeur|pas de valeur/i);
  });

  it("SC-01c — demande où l'éditrice range son code de secours et dit que le code ne s'écrit ni dans la fiche ni dans le dossier", () => {
    const texte = fiche();

    const lignes = lignesAvec(texte, /code de secours/i);
    expect(lignes.length).toBeGreaterThan(0);
    expect(lignes.join('\n')).toMatch(/où .*(range|rangé)|lieu de rangement/i);
    expect(texte).toMatch(/ne s'écrit (jamais )?ni dans la fiche ni dans le dossier/i);
  });

  it("SC-01d — demande, pour chaque compte, si sa récupération passe par la boîte e-mail de l'éditrice", () => {
    const texte = fiche();

    expect(texte).toMatch(/récupération/i);
    expect(texte).toMatch(/boîte e-mail de l'éditrice/i);
    for (const compte of [/plateforme/i, /dépôt/i, /nom de domaine/i, /adresse autorisée/i]) {
      const ligne = lignesAvec(texte, /récupération/i).find(
        (l) => compte.test(l) && /boîte e-mail de l'éditrice/i.test(l),
      );
      expect(ligne, `aucune ligne de récupération pour ${String(compte)}`).toBeDefined();
    }
  });
});

describe('la procédure de livraison', () => {
  it("SC-01e — jusqu'à son dernier geste, fait remplir la fiche, remettre le dossier au client dans un espace à lui et inscrire ce lieu dans la fiche", () => {
    const geste = gesteFinal();

    expect(geste).toMatch(/fiche d'instance/i);
    expect(geste).toMatch(/remplir/i);
    expect(geste).toMatch(/remettre le dossier au client/i);
    expect(geste).toMatch(/espace (à lui|du client|qui lui appartient)/i);
    expect(geste).toMatch(/inscri(re|s|t) (ce|le) lieu/i);
    expect(geste).toMatch(/docs\/dossier-d-instance/);
  });

  it("SC-01f — jusqu'à son dernier geste, fait retirer le dossier rempli de tout espace de l'intégrateur", () => {
    const geste = gesteFinal();

    expect(geste).toMatch(/retirer le dossier rempli/i);
    expect(geste).toMatch(/tout espace de l'intégrateur/i);
    // Le retrait vient après la remise.
    expect(geste.search(/retirer le dossier rempli/i)).toBeGreaterThan(geste.search(/remettre le dossier au client/i));
  });
});
