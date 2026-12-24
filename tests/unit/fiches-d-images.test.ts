/**
 * Ticket 04 du change 024 — FR-108 est gardé : chaque fiche d'image du contenu
 * de départ du produit porte une identité, un nom d'origine, une largeur, une
 * hauteur et une description (ADR-0022 : un fichier par objet).
 */
import { describe, it, expect } from 'vitest';

const FICHES = import.meta.glob<string>('/content/medias/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('fiches d\'images du contenu de départ', () => {
  it('SC-04a — chaque fiche porte identité, nom d\'origine, largeur, hauteur et description', () => {
    const fiches = Object.entries(FICHES);
    expect(fiches.length, 'le contenu de départ doit porter des fiches').toBeGreaterThan(0);

    for (const [chemin, brut] of fiches) {
      const fiche = JSON.parse(brut) as Record<string, unknown>;
      expect(typeof fiche.id, `${chemin} : identité`).toBe('string');
      expect(fiche.id, `${chemin} : identité non vide`).not.toBe('');
      expect(typeof fiche.nomOrigine, `${chemin} : nom d'origine`).toBe('string');
      expect(fiche.nomOrigine, `${chemin} : nom d'origine non vide`).not.toBe('');
      expect(Number.isInteger(fiche.largeur) && (fiche.largeur as number) > 0, `${chemin} : largeur`).toBe(true);
      expect(Number.isInteger(fiche.hauteur) && (fiche.hauteur as number) > 0, `${chemin} : hauteur`).toBe(true);
      expect(typeof fiche.description, `${chemin} : description`).toBe('string');
      expect(fiche.description, `${chemin} : description non vide`).not.toBe('');
    }
  });
});
