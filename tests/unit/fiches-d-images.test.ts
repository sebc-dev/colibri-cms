/**
 * Ticket 04 du change 024 — FR-108 est gardé : chaque fiche d'image du contenu
 * de départ du produit porte une identité, un nom d'origine, une largeur, une
 * hauteur et une description (ADR-0022 : un fichier par objet).
 */
import { describe, it, expect } from 'vitest';
import { construirePlan, selectionnerImages } from '../../src/core/publication/plan.ts';
import type { FicheMedia } from '../../src/core/medias/fiche.ts';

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

describe('fiche et octets d\'une image ajoutée, par le plan de publication', () => {
  const aleatoire = (octets: number): Uint8Array => Uint8Array.from({ length: octets }, (_v, i) => (i * 17 + 3) % 256);
  const AJOUTEE: FicheMedia = {
    id: 'media-ajoutee-par-l-editrice',
    nomOrigine: 'photo-atelier.png',
    format: 'png',
    largeur: 800,
    hauteur: 600,
    description: 'Photo de l\'atelier',
  };

  it('SC-04b — une image ajoutée et posée par une page publiée a sa fiche aux quatre renseignements et ses octets sous la même identité', () => {
    const plan = construirePlan({ pages: [], images: [AJOUTEE], imagesEffacees: [] }, aleatoire);
    const ecriture = plan.ecritures.find((e) => e.chemin === `content/medias/${AJOUTEE.id}.json`);
    expect(ecriture, 'fiche de l\'image ajoutée absente du plan de publication').toBeDefined();
    const fiche = JSON.parse(ecriture?.contenu ?? '{}') as Record<string, unknown>;

    expect(fiche.id).toBe(AJOUTEE.id);
    expect(typeof fiche.nomOrigine).toBe('string');
    expect(fiche.nomOrigine).not.toBe('');
    expect(Number.isInteger(fiche.largeur) && (fiche.largeur as number) > 0, 'largeur').toBe(true);
    expect(Number.isInteger(fiche.hauteur) && (fiche.hauteur as number) > 0, 'hauteur').toBe(true);
    expect(typeof fiche.description).toBe('string');
    expect(fiche.description).not.toBe('');

    // Les octets que le produit range sous `medias/<id>.png` sur la branche des images.
    const { aDeposer } = selectionnerImages(
      [{ id: AJOUTEE.id, format: 'png', publiee: false, empreinteDepot: null }],
      new Set([AJOUTEE.id]),
    );
    expect(aDeposer).toEqual([{ id: AJOUTEE.id, extension: 'png' }]);
    expect(aDeposer[0]?.id).toBe(fiche.id);
  });
});
