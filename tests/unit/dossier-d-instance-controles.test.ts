/**
 * Ticket 01 du change 025 — Les deux contrôles du produit lisent tout `docs/dossier-d-instance/`
 * (openspec/changes/025-dossier-d-instance/tickets/01-*.md).
 *
 * Les contrôles sont ceux de l'outil de livraison et du contrôle d'instance (`controlerLesFichiersVersionnes`) :
 * même jugement, appliqué aux vrais fichiers du dossier. Les identifiants de l'intégrateur sont recomposés
 * ici, jamais écrits d'un seul tenant.
 */
import { describe, it, expect } from 'vitest';
import { controlerLesFichiersVersionnes } from '../../src/platform/instance/controle.ts';
import { engendrerCodeDeSecours, grouperCodeDeSecours } from '../../src/core/auth/code.ts';

const FICHIERS = import.meta.glob<string>('/docs/dossier-d-instance/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function dossier(): { chemin: string; texte: string }[] {
  const fichiers = Object.entries(FICHIERS).map(([chemin, texte]) => ({ chemin, texte }));
  const chemins = fichiers.map((f) => f.chemin);
  expect(chemins, 'présentation absente du modèle de dossier').toContain('/docs/dossier-d-instance/README.md');
  expect(chemins, 'fiche absente du modèle de dossier').toContain('/docs/dossier-d-instance/fiche-d-instance.md');
  return fichiers;
}

/** Les identifiants de l'intégrateur, recomposés pour que ce fichier ne les porte pas en clair. */
const IDENTIFIANTS_INTEGRATEUR = [['isom', 'etria'].join(''), ['sebc', '-dev'].join(''), ['sebc', '.dev'].join('')];

/** Forme d'un code de secours (ADR-0032) : 26 signes de l'alphabet Crockford, en groupes de 4 séparés d'une espace, ou d'un seul tenant. */
const SIGNE = '[0-9A-HJKMNP-TV-Z]';
const FORMES_DE_CODE_DE_SECOURS = [
  new RegExp(`\\b${SIGNE}{4}(?: ${SIGNE}{4}){5} ${SIGNE}{2}\\b`),
  new RegExp(`\\b${SIGNE}{26}\\b`),
];

function ressembleAUnCodeDeSecours(ligne: string): boolean {
  return FORMES_DE_CODE_DE_SECOURS.some((forme) => forme.test(ligne));
}

describe('les contrôles du produit lisent le modèle de dossier', () => {
  it("SC-01g — avec les identifiants de l'intégrateur désignés, le contrôle n'en trouve aucun dans le dossier", () => {
    const refus = controlerLesFichiersVersionnes(dossier(), IDENTIFIANTS_INTEGRATEUR);

    expect(refus.filter((r) => r.motif.includes('identifiant désigné'))).toEqual([]);
  });

  it("SC-01h — le contrôle n'y trouve aucune valeur de la forme d'une clé d'accès ni d'un code de secours", () => {
    const fichiers = dossier();

    expect(controlerLesFichiersVersionnes(fichiers, []).filter((r) => r.motif.includes("clé d'accès"))).toEqual([]);
    for (const { chemin, texte } of fichiers) {
      for (const [i, ligne] of texte.split(/\r?\n/).entries()) {
        expect(ressembleAUnCodeDeSecours(ligne), `${chemin} (ligne ${String(i + 1)}) : valeur de la forme d'un code de secours`).toBe(false);
      }
    }
  });
});

describe('l\'oracle de forme du code de secours', () => {
  it('SC-01h — repère un vrai code de secours, groupé ou d\'un seul tenant', () => {
    for (let i = 0; i < 50; i++) {
      const code = engendrerCodeDeSecours();
      expect(ressembleAUnCodeDeSecours(`Code : ${grouperCodeDeSecours(code)}`)).toBe(true);
      expect(ressembleAUnCodeDeSecours(`Code : ${code}`)).toBe(true);
    }
  });
});
