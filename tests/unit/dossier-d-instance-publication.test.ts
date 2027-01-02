/**
 * Ticket 03 du change 025 — La procédure de publication du modèle de dossier
 * (openspec/changes/025-dossier-d-instance/tickets/03-*.md).
 *
 * Le test lit les vrais textes du modèle de dossier. L'identité des étapes avec l'écran « Aide » est
 * vérifiée par `tests/integration/ecran-aide.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import { TEXTE_BOUTON_SE_DECONNECTER } from '../../src/admin/textes.ts';

const PUBLICATION = import.meta.glob<string>('/docs/dossier-d-instance/publication.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const REDEPLOIEMENT = import.meta.glob<string>('/docs/dossier-d-instance/redeploiement.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Les termes de développeur que la procédure, lue par l'éditrice, ne porte jamais (FR-117). */
const TERMES_DE_DEVELOPPEUR: Readonly<Record<string, RegExp>> = {
  déploiement: /(?<!\p{L})(?:re)?d[ée]plo(?:iements?|yer|yez|yée?s?)(?!\p{L})/iu,
  dépôt: /(?<!\p{L})d[ée]p[ôo]ts?(?!\p{L})/iu,
  build: /(?<!\p{L})builds?(?!\p{L})/iu,
  base: /(?<!\p{L})bases?(?!\p{L})/iu,
  clé: /(?<!\p{L})cl(?:é|ef)s?(?!\p{L})/iu,
  commit: /(?<!\p{L})commits?(?!\p{L})/iu,
  branche: /(?<!\p{L})branches?(?!\p{L})/iu,
};

function termesTrouves(texte: string): string[] {
  return Object.entries(TERMES_DE_DEVELOPPEUR)
    .filter(([, motif]) => motif.test(texte.normalize('NFC')))
    .map(([terme]) => terme);
}

function publication(): string {
  const texte = Object.values(PUBLICATION).join('');
  expect(texte, 'docs/dossier-d-instance/publication.md absent : la partie reste à écrire').not.toBe('');
  return texte;
}

/** Le texte visible : la cible d'un lien Markdown n'en fait pas partie. */
function texteVisible(markdown: string): string {
  return markdown
    .replace(/\[([^[\]]*)\]\([^()]*\)/g, '$1')
    .replace(/\*\*|__|[*`]/g, '')
    .replace(/’/g, "'")
    .normalize('NFC')
    .replace(/\s+/g, ' ');
}

/** Les étapes numérotées, lignes de suite (en retrait) comprises. */
function etapes(markdown: string): string[] {
  const liste: string[] = [];
  let dansUneEtape = false;
  for (const ligne of markdown.split(/\r?\n/)) {
    const debut = /^\s*\d+\.\s+(\S.*)$/.exec(ligne);
    if (debut) {
      liste.push(debut[1]);
      dansUneEtape = true;
    } else if (dansUneEtape && /^\s+\S/.test(ligne)) {
      liste[liste.length - 1] += ` ${ligne.trim()}`;
    } else {
      dansUneEtape = false;
    }
  }
  return liste.map(texteVisible);
}

/** Le rang de la première étape, à partir de `depuis`, qui porte tous les motifs. */
function rang(liste: string[], depuis: number, motifs: RegExp[], geste: string): number {
  const trouve = liste.findIndex((etape, i) => i >= depuis && motifs.every((motif) => motif.test(etape)));
  expect(trouve, `étape « ${geste} » absente, ou hors de son ordre`).toBeGreaterThanOrEqual(0);
  return trouve;
}

describe('la procédure de publication du dossier', () => {
  it('SC-03e — donne, dans l’ordre, la correction d’une page, son aperçu, la publication et le constat que le site public est à jour', () => {
    const liste = etapes(publication());

    expect(liste.length).toBeLessThanOrEqual(6);
    const correction = rang(liste, 0, [/corrig/i], 'corriger');
    expect(liste.slice(0, correction + 1).join(' ')).toMatch(/\bpages?\b/i);
    const apercu = rang(liste, correction + 1, [/aperçu/i], 'aperçu');
    const geste = rang(liste, apercu + 1, [/publi(?:ez|er)(?!\p{L})/iu], 'publier');
    const constat = rang(liste, geste + 1, [/à jour/i], 'constat');
    expect(liste[constat]).toMatch(/\bsite\b/i);
  });

  it('SC-03f — le contrôle du produit ne trouve aucun terme de développeur dans la procédure de publication du dossier', () => {
    expect(termesTrouves(texteVisible(publication()))).toEqual([]);
  });

  it('SC-03f — le contrôle repère chacun des termes de développeur, et laisse passer le texte de l’éditrice', () => {
    for (const terme of Object.keys(TERMES_DE_DEVELOPPEUR)) {
      expect(termesTrouves(`Ouvrez le ${terme}.`)).toEqual([terme]);
    }
    expect(termesTrouves('Prévenez la personne qui s’occupe de votre site : « Remettre le site en ligne ».')).toEqual([]);
  });

  it('SC-03g — dit que les corrections restent en place quand la publication n’aboutit pas, et renvoie à la procédure « Remettre le site en ligne »', () => {
    const texte = texteVisible(publication());

    expect(texte).toMatch(/n'aboutit pas|n'a pas abouti/i);
    expect(texte).toMatch(/(?:corrections|modifications) restent en place/i);
    expect(texte).toContain('Remettre le site en ligne');
    // Le titre désigné est bien celui que porte la procédure du dossier.
    expect(Object.values(REDEPLOIEMENT).join('')).toMatch(/^#\s+Remettre le site en ligne\s*$/m);
  });

  it('SC-01j (032) — dit, sous « Ouvrir votre administration », comment se déconnecter, avec le libellé du geste', () => {
    const section = publication().split(/^## /m).find((partie) => partie.startsWith('Ouvrir votre administration'));

    expect(texteVisible(section ?? '')).toContain(`« ${TEXTE_BOUTON_SE_DECONNECTER} »`);
  });
});
