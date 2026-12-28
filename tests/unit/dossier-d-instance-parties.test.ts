/**
 * Ticket 05 du change 025 — Le réétablissement, dernière des six parties du modèle de dossier
 * (openspec/changes/025-dossier-d-instance/tickets/05-*.md).
 *
 * Le test lit les vrais textes du modèle de dossier.
 */
import { describe, it, expect } from 'vitest';

const FICHIERS = import.meta.glob<string>('/docs/dossier-d-instance/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function partie(nom: string): string {
  const texte = FICHIERS[`/docs/dossier-d-instance/${nom}`] ?? '';
  expect(texte, `docs/dossier-d-instance/${nom} absent : la partie reste à écrire`).not.toBe('');
  return texte;
}

const SIX_PARTIES = [
  { nom: 'README.md', titre: /^# Dossier d'instance\s*$/m },
  { nom: 'fiche-d-instance.md', titre: /^# Fiche d'instance\s*$/m },
  { nom: 'redeploiement.md', titre: /^# Remettre le site en ligne\s*$/m },
  { nom: 'publication.md', titre: /^# Publier\s*$/m },
  { nom: 'reconstruction.md', titre: /^# Reconstruire le site sans le CMS\s*$/m },
  { nom: 'reetablissement.md', titre: /^# Réétablir l['’]accès à l['’]administration\s*$/m },
];

describe('le modèle de dossier est complet', () => {
  it.each(SIX_PARTIES)('SC-05a — le modèle porte la partie $nom, avec son titre', ({ nom, titre }) => {
    expect(partie(nom)).toMatch(titre);
  });
});

describe('la procédure de réétablissement', () => {
  it('SC-05b — chaque geste ne demande que le compte de la plateforme du client et la nouvelle boîte de l’éditrice', () => {
    const texte = partie('reetablissement.md');

    // Les quatre gestes, numérotés.
    expect(texte).toMatch(/^1\. /m);
    expect(texte).toMatch(/^4\. /m);
    expect(texte).toMatch(/compte de la plateforme/i);
    expect(texte).toMatch(/adresse de destination/i);
    expect(texte).toMatch(/nouvelle boîte/i);
    expect(texte).toMatch(/console/i);
    expect(texte).toMatch(/une seule ligne/i);
    // Ce que la procédure dit de ce geste.
    expect(texte).toMatch(/retirer[^.]*prestataire/i);
    expect(texte).toMatch(/toutes les sessions/i);
    expect(texte).toMatch(/rejou[^.]*en entier/i);
    // Aucun terminal, aucun outil à installer, aucune clé créée, personne d'extérieur au client.
    expect(texte).not.toMatch(/\b(npm|npx|wrangler|git|node)\b/i);
    expect(texte).not.toMatch(/JETON_|API Tokens|Fine-grained/i);
    expect(texte).not.toMatch(/intégrateur/i);
  });

  it('SC-05f — aucun geste ne lit, n’affiche ni ne transmet un code de secours', () => {
    const texte = partie('reetablissement.md');

    // Les commandes ne font que retirer l'empreinte : aucune lecture de la table du code.
    expect(texte).toMatch(/delete from code_de_secours;/);
    expect(texte).not.toMatch(/\bselect\b[^;`]*code_de_secours/i);
    expect(texte.match(/code_de_secours/g)).toHaveLength(1);
    // Le nouveau code est créé par l'éditrice, sur son écran, jamais par une autre personne.
    expect(texte).toMatch(/l['’]éditrice[^.]*crée[^.]*code de secours/i);
    expect(texte).toContain('« Code de secours »');
    expect(texte).toMatch(/personne d['’]autre|jamais par une autre personne/i);
  });
});
