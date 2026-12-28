/**
 * Ticket 08 du change 025 — La fiche s'adresse au client
 * (openspec/changes/025-dossier-d-instance/tickets/08-*.md).
 *
 * Le test lit le vrai texte (`docs/dossier-d-instance/fiche-d-instance.md`).
 */
import { describe, it, expect } from 'vitest';

const TEXTES = import.meta.glob<string>('/docs/dossier-d-instance/fiche-d-instance.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function fiche(): string {
  const texte = Object.values(TEXTES).join('');
  expect(texte, 'docs/dossier-d-instance/fiche-d-instance.md absent : la fiche reste à écrire').not.toBe('');
  return texte;
}

/** Le texte remis à plat : un retour à la ligne de repli ne coupe plus une phrase. */
function aPlat(texte: string): string {
  return texte.replace(/\s+/g, ' ');
}

/** Les lignes à blanc du texte, hors tableau. */
function lignesABlanc(texte: string): string[] {
  return texte.split('\n').filter((ligne) => ligne.includes('___'));
}

/** La section des comptes qui dépendent de la boîte : de son titre au titre suivant. */
function sectionDesDependances(texte: string): string {
  const lignes = texte.split('\n');
  const debut = lignes.findIndex((ligne) => /^## .*dépendent de la boîte de l['’]adresse autorisée/i.test(ligne));
  expect(debut, 'aucune section sur les comptes qui dépendent de la boîte de l’adresse autorisée').toBeGreaterThanOrEqual(0);
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex((ligne) => /^#{1,2} /.test(ligne));
  return (fin === -1 ? suite : suite.slice(0, fin)).join('\n');
}

describe('la fiche à remplir, remise au client', () => {
  it("SC-08a — demande l'adresse du site et l'adresse de l'administration, chacune sur sa ligne à remplir, sans en faire composer une", () => {
    const texte = fiche();
    const aRemplir = lignesABlanc(texte);

    expect(aRemplir.filter((ligne) => /^- Adresse du site : _+$/.test(ligne))).toHaveLength(1);
    expect(aRemplir.filter((ligne) => /^- Adresse de l['’]administration : _+$/.test(ligne))).toHaveLength(1);
    expect(texte).not.toMatch(/\/admin\b/i);
    expect(aPlat(texte)).not.toMatch(/suivie? de|à cette adresse/i);
  });

  it("SC-08b — commence par ce qu'elle fait remplir, sans texte adressé à la personne qui la remplit", () => {
    const texte = fiche();

    // Après le titre : la première section, puis aussitôt une ligne à remplir.
    const [titre, premiereSection, premiereLigne] = texte.split('\n').filter((ligne) => ligne.trim() !== '');
    expect(titre).toBe("# Fiche d'instance");
    expect(premiereSection).toBe('## Le site');
    expect(premiereLigne).toMatch(/^- .+ : _+$/);
    // Aucune consigne de livraison ni de garde n'est reléguée plus bas.
    expect(aPlat(texte)).not.toMatch(/à la livraison|la fiche ne demande|une fois remplie|le client/i);
  });

  it("SC-08c — dit qu'un compte récupéré par la boîte de l'adresse autorisée se perd avec elle, puis le demande pour la plateforme, le dépôt et le nom de domaine", () => {
    const section = sectionDesDependances(fiche());

    // L'enjeu et la consigne précèdent les lignes à remplir.
    const avant = aPlat(section.slice(0, section.indexOf('___')));
    expect(avant).toMatch(/adresse autorisée[^.]*perdue[^.]*compte[^.]*(aussi|avec elle)/i);
    expect(avant).toMatch(/oui s['’]il se récupère par la boîte de l['’]adresse autorisée[^.]*\bnon\b/i);

    const demandes = lignesABlanc(section);
    expect(demandes).toHaveLength(3);
    expect(demandes[0]).toMatch(/^- Compte de la plateforme : _+$/);
    expect(demandes[1]).toMatch(/^- Compte du dépôt : _+$/);
    expect(demandes[2]).toMatch(/^- Nom de domaine, chez son registraire : _+$/);
  });
});
