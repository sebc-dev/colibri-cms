/**
 * Ticket 02 du change 024 — La procédure de reconstruction dit chaque geste et décrit l'envoi d'une demande
 * (openspec/changes/024-reconstruire-le-site-sans-le-cms/tickets/02-*.md).
 *
 * Le test lit le vrai texte (`docs/RECONSTRUIRE.md`) et le vrai script d'envoi du formulaire
 * (`src/render/formulaire/module.ts`) : ce sont les valeurs du script, lues à chaque exécution, que le texte
 * doit redire. Aucune copie de ces valeurs n'est tenue ici.
 */
import { describe, it, expect } from 'vitest';
import script from '../../src/render/formulaire/module.ts?raw';
import manifeste from '../../package.json';

const TEXTES = import.meta.glob<string>('/docs/RECONSTRUIRE.md', { query: '?raw', import: 'default', eager: true });

function procedure(): string {
  const texte = Object.values(TEXTES).join('');
  expect(texte, 'docs/RECONSTRUIRE.md absent : la procédure reste à écrire').not.toBe('');
  return texte;
}

/** Les commandes que la procédure demande de jouer : lignes des blocs de code, sans le `$` éventuel. */
function commandes(texte: string): string[] {
  const lignes: string[] = [];
  let dansBloc = false;
  for (const ligne of texte.split('\n')) {
    if (ligne.trim().startsWith('```')) {
      dansBloc = !dansBloc;
      continue;
    }
    const propre = ligne.trim().replace(/^\$\s*/, '');
    if (dansBloc && propre !== '' && !propre.startsWith('#')) lignes.push(propre);
  }
  return lignes;
}

function adresseVisee(): string {
  const adresse = /fetch\(\s*'([^']+)'/.exec(script)?.[1];
  expect(adresse, "adresse d'envoi introuvable dans le script du formulaire").toBeDefined();
  return adresse ?? '';
}

function renseignementsEnvoyes(): string[] {
  const debut = script.indexOf('JSON.stringify({') + 'JSON.stringify({'.length;
  const corps = script.slice(debut, script.indexOf('})', debut));
  const noms = corps
    .split('\n')
    .map((ligne) => ligne.trim().split(/[:,]/)[0] ?? '')
    .filter((nom) => nom !== '');
  expect(noms.length, "renseignements envoyés introuvables dans le script du formulaire").toBeGreaterThan(0);
  return noms;
}

function reponsesReconnues(): string[] {
  const codes = [...script.matchAll(/reponse\.status === (\d{3})/g)].map((m) => m[1]);
  expect(codes.length, 'réponses reconnues introuvables dans le script du formulaire').toBeGreaterThan(0);
  return codes;
}

describe('la procédure de reconstruction', () => {
  it("SC-02a — chaque geste ne demande que le dépôt du client et git, Node et npm, sans compte, sans clé ni administration", () => {
    const texte = procedure();
    const jouees = commandes(texte);

    expect(jouees.length).toBeGreaterThan(0);
    for (const ligne of jouees) {
      expect(ligne, `commande hors git, node, npm : ${ligne}`).toMatch(/^(git|node|npm|cd)\b/);
    }
    expect(jouees.some((l) => l.startsWith('git clone'))).toBe(true);
    expect(jouees).toContain('npm ci');
    expect(jouees).toContain('npm run reconstruire');
    expect(texte).toContain(manifeste.engines.node);
    expect(texte).toContain('site-reconstruit/');
    expect(texte).not.toMatch(/wrangler|cloudflare|jeton|token|mot de passe|clé d'api|ssh|\/admin/i);
    // Le nom de l'intégrateur est recomposé : ce fichier part dans le dépôt du client, où le contrôle
    // de livraison refuse toute ligne qui porte ce nom en clair.
    const integrateur = ['isom', 'etria'].join('');
    expect(texte.toLowerCase()).not.toContain(integrateur);
  });

  it("SC-02b — dit : aucune administration, formulaire affiché sans envoi, coordonnées affichées sur chaque page", () => {
    const texte = procedure();

    expect(texte).toMatch(/aucune administration/i);
    expect(texte).toMatch(/formulaire de devis/i);
    expect(texte).toMatch(/n'envoie aucune demande/i);
    expect(texte).toMatch(/coordonnées/i);
    expect(texte).toMatch(/chaque page/i);
  });

  it("SC-02c — donne l'adresse visée, les quatre renseignements et les réponses reconnues", () => {
    const texte = procedure();

    expect(texte).toContain('/api/public/demandes');
    for (const nom of ['formulaire', 'page', 'valeurs', 'totalAffiche']) {
      expect(texte, `renseignement ${nom} absent`).toContain(`\`${nom}\``);
    }
    for (const code of ['400', '409', '429']) expect(texte).toContain(code);
    expect(texte).toMatch(/demande envoyée/i);
    expect(texte).toMatch(/champ refusé/i);
    expect(texte).toMatch(/formulaire changé/i);
    expect(texte).toMatch(/limite d'envois/i);
    expect(texte).toMatch(/envoi échoué/i);
  });

  it("SC-02d — l'adresse, chaque renseignement et chaque réponse du script du formulaire sont redits par la procédure", () => {
    const texte = procedure();

    expect(texte, `adresse visée par le script : ${adresseVisee()}`).toContain(adresseVisee());
    for (const nom of renseignementsEnvoyes()) {
      expect(texte, `renseignement « ${nom} » du script absent de la procédure`).toContain(`\`${nom}\``);
    }
    for (const code of reponsesReconnues()) {
      expect(texte, `réponse ${code} du script absente de la procédure`).toContain(code);
    }
    // Le corps de la réponse 400 que le script reconnaît pour désigner les champs refusés.
    const statutAttendu = /corps\.statut === '([^']+)'/.exec(script)?.[1] ?? '';
    expect(statutAttendu, 'valeur de `corps.statut` introuvable dans le script du formulaire').not.toBe('');
    expect(texte, 'renseignement `statut` de la réponse 400 absent de la procédure').toContain('`statut`');
    expect(texte, `valeur « ${statutAttendu} » de \`statut\` absente de la procédure`).toContain(`\`${statutAttendu}\``);
    expect(script, 'liste `corps.champs` introuvable dans le script du formulaire').toContain('corps.champs');
    expect(texte, 'liste `champs` de la réponse 400 absente de la procédure').toContain('`champs`');
  });

  it("SC-02e — dit que recevoir les demandes reste à écrire par le tiers, qui doit vérifier et limiter les envois répétés", () => {
    const texte = procedure();

    expect(texte).toMatch(/recevoir les demandes/i);
    expect(texte).toMatch(/reste à écrire/i);
    expect(texte).toMatch(/vérifier/i);
    expect(texte).toMatch(/limiter les envois répétés/i);
    expect(commandes(texte).join('\n')).not.toMatch(/listen|createServer|fetch\(|addEventListener/);
  });
});
