/**
 * Ticket 01 du change 031 — Le dossier d'instance comble les manques relevés par l'épreuve de passation
 * (openspec/changes/031-le-dossier-comble-les-manques-de-l-epreuve/tickets/01-*.md, issue #514).
 *
 * Le test lit les vrais textes du modèle de dossier. Ce qu'ils disent de la connexion est comparé aux
 * constantes et aux textes du produit : le dossier ne peut pas s'en écarter en silence.
 */
import { describe, it, expect } from 'vitest';
import { DUREE_DE_VIE_CODE_SECONDES } from '../../src/core/auth/code.ts';
import { PLAFOND_CODES_PAR_HEURE } from '../../src/core/auth/regles.ts';
import { TEXTE_LIEN_ADRESSE_EMAIL, TEXTE_LIEN_REPRISE } from '../../src/admin/textes.ts';

const DOSSIER = import.meta.glob<string>('/docs/dossier-d-instance/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const SOURCES = import.meta.glob<string>(
  ['/src/pages/admin/connexion.astro', '/src/platform/email/index.ts', '/wrangler.astro.jsonc'],
  { query: '?raw', import: 'default', eager: true },
);

function partie(nom: string): string {
  const texte = DOSSIER[`/docs/dossier-d-instance/${nom}`] ?? '';
  expect(texte, `docs/dossier-d-instance/${nom} absent`).not.toBe('');
  return texte;
}

/** Le texte remis à plat : ni repli de ligne, ni apostrophe courbe, ni marque de code. */
function aPlat(texte: string): string {
  return texte.replace(/’/g, "'").replace(/`/g, '').replace(/\s+/g, ' ');
}

/** Ce qui suit un titre, jusqu'au titre suivant de même rang ou de rang supérieur. */
function sousLeTitre(texte: string, titre: RegExp): string {
  const lignes = texte.split('\n');
  const debut = lignes.findIndex((ligne) => /^#+ /.test(ligne) && titre.test(ligne));
  expect(debut, `aucun titre ne répond à ${String(titre)}`).toBeGreaterThanOrEqual(0);
  const rang = lignes[debut].indexOf(' ');
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex((ligne) => /^#+ /.test(ligne) && ligne.indexOf(' ') <= rang);
  return (fin === -1 ? suite : suite.slice(0, fin)).join('\n');
}

/** Le geste numéroté d'une section, jusqu'au geste suivant. */
function geste(section: string, numero: number): string {
  const trouve = section.split(/^(?=\d+\. )/m).find((bloc) => bloc.startsWith(`${String(numero)}. `));
  expect(trouve, `geste ${String(numero)} absent`).toBeDefined();
  return trouve ?? '';
}

/** Les comptes de la fiche : pour chaque ligne du tableau, ses cases par nom de colonne. */
function comptes(): Record<string, string>[] {
  const [entete, , ...lignes] = partie('fiche-d-instance.md')
    .split('\n')
    .filter((ligne) => ligne.startsWith('|'))
    .map((ligne) => ligne.split('|').slice(1, -1).map((c) => c.trim()));
  return lignes.map((cases) => Object.fromEntries(entete.map((nom, i) => [nom, cases[i]])));
}

function compte(nom: RegExp): Record<string, string> {
  const trouves = comptes().filter((ligne) => nom.test(ligne.Compte));
  expect(trouves, `une seule ligne de compte pour ${String(nom)}`).toHaveLength(1);
  return trouves[0];
}

const PLATEFORME = /^Compte de la plateforme/;
const DEPOT = /^Compte du dépôt/;
const DOMAINE = /^Nom de domaine/;
const BOITE = /^Boîte de l'adresse autorisée/;

describe('la fiche se remplit à sa seule lecture', () => {
  it("SC-01a — chaque compte porte, sur sa ligne, l'endroit où lire la réponse", () => {
    expect(comptes()).toHaveLength(4);
    expect(compte(PLATEFORME)['Où le lire']).toMatch(/session ouverte[^.]*affiche le nom du compte/i);
    expect(compte(DEPOT)['Où le lire']).toMatch(/session ouverte[^.]*affiche le nom d'utilisateur/i);
    expect(compte(DOMAINE)['Où le lire']).toMatch(
      /facture[^.]*nomme le registraire et le titulaire[^.]*nom du compte est celui avec lequel on se connecte chez ce registraire/i,
    );
    expect(compte(BOITE)['Où le lire']).toMatch(/nom du compte est l'adresse e-mail/i);
  });

  it('SC-01b — nomme le fournisseur de la plateforme et du dépôt, et demande celui du nom de domaine et de la boîte', () => {
    expect(compte(PLATEFORME).Fournisseur).toBe('Cloudflare');
    expect(compte(DEPOT).Fournisseur).toBe('GitHub');
    expect(compte(DOMAINE).Fournisseur).toBe('');
    expect(compte(BOITE).Fournisseur).toBe('');
  });

  it('SC-01c — demande le nom de chaque compte chez son fournisseur, et dit que ce nom désigne le compte à ouvrir', () => {
    for (const ligne of comptes()) {
      expect(ligne['Nom du compte'], `« Nom du compte » n'est pas à remplir : ${ligne.Compte}`).toBe('');
      expect(ligne['Ouvert au nom de']).toBe('');
    }
    const section = aPlat(sousLeTitre(partie('fiche-d-instance.md'), /^## Les comptes$/));
    expect(section).toMatch(/deux comptes[^.]*au même nom[^.]*nom du compte[^.]*lequel ouvrir/i);
  });

  it('SC-01d — la ligne du nom de domaine dit quoi écrire quand il est enregistré chez la plateforme', () => {
    const consigne = compte(DOMAINE)['Où le lire'];

    expect(consigne).toMatch(/enregistré chez la plateforme[^.]*écrire « compte de la plateforme »/i);
    expect(consigne).toMatch(/un seul compte/i);
    // La dernière section pose la question pour les deux lignes : elle dit qu'elles ont la même réponse.
    const dependances = aPlat(sousLeTitre(partie('fiche-d-instance.md'), /dépendent de la boîte/));
    expect(dependances).toMatch(/enregistré chez la plateforme[^.]*même réponse/i);
  });

  it("SC-01e — dit comment rattacher un compte à une autre boîte, et de commencer par celui de la plateforme", () => {
    const section = aPlat(sousLeTitre(partie('fiche-d-instance.md'), /dépendent de la boîte/));

    expect(section).toMatch(/\boui\b[^.]*remplacer[^.]*adresse e-mail[^.]*autre boîte[^.]*écrire non/i);
    expect(section).toMatch(/commencer par le compte de la plateforme/i);
  });
});

describe('« Remettre le site en ligne »', () => {
  it('SC-01f — dit où est « Retry build », et qu’il est proposé aussi sur une construction réussie', () => {
    const relance = aPlat(geste(sousLeTitre(partie('redeploiement.md'), /^## Situation 1/), 2));

    expect(relance).toContain('« Retry build »');
    expect(relance).toMatch(/ouvrant la ligne[^.]*construction[^.]*menu à trois points de cette ligne/i);
    expect(relance).toMatch(/aussi[^.]*construction[^.]*réussi/i);
  });

  it('SC-01g — désigne le dépôt de la clé neuve par la ligne « Dépôt du site » de la fiche', () => {
    const lignes = partie('fiche-d-instance.md').split('\n').filter((ligne) => ligne.startsWith('- Dépôt du site'));
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatch(/github\.com\/.* : _+$/);

    const creation = aPlat(geste(sousLeTitre(partie('redeploiement.md'), /Poser une clé neuve/), 1));
    expect(creation).toMatch(/limitée à ce seul dépôt/i);
    expect(creation).toMatch(/« Compte du dépôt » et « Dépôt du site » de la fiche d'instance/i);
  });

  it("SC-01h — fait supprimer l'ancienne clé, restée valable, après une publication réussie", () => {
    const poser = sousLeTitre(partie('redeploiement.md'), /Poser une clé neuve/);

    expect(aPlat(geste(poser, 4))).toMatch(/constater que la publication passe/i);
    const suppression = aPlat(geste(poser, 5));
    expect(suppression).toMatch(/supprimer l'ancienne clé/i);
    expect(suppression).toMatch(/reste valable tant qu'elle n'est pas supprimée/i);
    // La clé neuve porte un nom à elle : on ne supprime pas l'une pour l'autre.
    expect(aPlat(geste(poser, 1))).toMatch(/un nom qui la distingue de l'ancienne/i);
  });

  it('SC-01h — en situation 3, fait supprimer les deux anciennes clés, seulement si le geste 4 les a remplacées', () => {
    const situation3 = sousLeTitre(partie('redeploiement.md'), /^## Situation 3/);

    const reprise = aPlat(geste(situation3, 4));
    expect(reprise).toContain('JETON_DEPOT');
    expect(reprise).toContain('JETON_ADRESSES_EMAIL');
    expect(reprise).toMatch(/Email Routing Addresses[^.]*un nom qui la distingue de l'ancienne/i);
    // Le geste 4 se saute quand le Worker existe encore : ses clés servent toujours, rien n'est à supprimer.
    const fin = aPlat(geste(situation3, 6));
    expect(fin).toMatch(/constater que la publication passe/i);
    expect(fin).toMatch(/si le geste 4 a été joué[^.]*supprimer[^.]*les deux anciennes clés/i);
    expect(fin).toMatch(/restent valables tant qu'elles ne sont pas supprimées/i);
  });
});

describe("« Réétablir l'accès à l'administration »", () => {
  const gestes = (): string => sousLeTitre(partie('reetablissement.md'), /^## Les gestes/);

  it("SC-01i — dit qu'aucun lien n'est à attendre pour une adresse déjà marquée vérifiée", () => {
    const ajout = aPlat(geste(gestes(), 1));

    expect(ajout).toMatch(/liste des adresses de destination[^.]*déjà[^.]*vérifiée/i);
    expect(ajout).toMatch(/aucun lien n'est à attendre[^.]*passer au geste 2/i);
    // Le constat vient avant le lien à suivre.
    expect(ajout.search(/aucun lien/i)).toBeLessThan(ajout.search(/suivre le lien/i));
  });

  it("SC-01j — fait lire et noter l'adresse en place avant le bloc qui l'efface", () => {
    const bloc = geste(gestes(), 2);

    const lecture = bloc.indexOf('select adresse from adresses_autorisees;');
    const consigne = bloc.search(/\bnoter\b/i);
    const effacement = bloc.indexOf('delete from adresses_autorisees;');
    expect(lecture).toBeGreaterThanOrEqual(0);
    expect(consigne).toBeGreaterThanOrEqual(0);
    expect(effacement).toBeGreaterThan(Math.max(lecture, consigne));
  });

  it("SC-01k — dit quoi vérifier, puis quoi faire, quand le code de connexion n'arrive pas", () => {
    const section = aPlat(sousLeTitre(partie('reetablissement.md'), /^## Si le code de connexion n'arrive pas/));

    expect(section).toMatch(/même façon[^.]*adresse[^.]*faute de frappe/i);
    expect(section).toMatch(/indésirables/i);
    expect(section).toMatch(/adresses de destination[^.]*vérifiée/i);
    expect(section).toMatch(/journal du Worker/i);
    expect(section).toMatch(/avec une autre boîte/i);
    expect(section).toMatch(/adresse à garder pour un retour[^.]*celle notée la première fois/i);
    // Les noms cités sont ceux du produit.
    const sources = Object.values(SOURCES).join('\n');
    for (const nom of ['Votre code de connexion', 'EXPEDITEUR_CODE_CONNEXION', '[connexion] envoi du code échoué']) {
      expect(section).toContain(nom);
      expect(sources, `« ${nom} » n'est plus dans le produit`).toContain(nom);
    }
    expect(aPlat(geste(gestes(), 4))).toMatch(/n'arrive pas/i);
  });

  it("SC-01l — décrit le retour à une adresse déjà vérifiée quand l'éditrice n'entre plus", () => {
    const section = aPlat(sousLeTitre(partie('reetablissement.md'), /^## Revenir à une adresse déjà vérifiée/));

    expect(section).toContain(`« ${TEXTE_LIEN_ADRESSE_EMAIL} »`);
    expect(section).toMatch(/tant que l'éditrice entre[^.]*cette procédure ne sert pas/i);
    expect(section).toMatch(/si elle n'entre plus[^.]*gestes 2 à 4/i);
    expect(section).toMatch(/geste 1 se saute/i);
    expect(section).toMatch(/l'éditrice en crée un nouveau/i);
  });
});

describe('« Publier » décrit la connexion', () => {
  it('SC-01m — dit, avant les étapes, comment demander et recopier le code, et ses limites', () => {
    const texte = partie('publication.md');
    const section = aPlat(sousLeTitre(texte, /^## Ouvrir votre administration/));

    expect(texte.indexOf('## Ouvrir votre administration')).toBeLessThan(texte.indexOf('## Mettre votre site à jour'));
    expect(section).toMatch(/adresse autorisée/i);
    // Les boutons portent le nom que l'écran de connexion leur donne.
    const ecran = SOURCES['/src/pages/admin/connexion.astro'];
    for (const bouton of ['Recevoir un code', 'Se connecter']) {
      expect(section).toContain(`« ${bouton} »`);
      expect(ecran).toContain(bouton);
    }
    // Sans la boîte : le code de secours, puis l'adresse remplacée, comme le dit l'écran « Aide ».
    const sansBoite = section.slice(section.indexOf(`« ${TEXTE_LIEN_REPRISE} »`));
    expect(section).toContain(`« ${TEXTE_LIEN_REPRISE} »`);
    expect(sansBoite).toMatch(/code de secours[^.]*puis remplacez votre adresse/i);
    expect(sansBoite).toContain(`depuis l'écran « ${TEXTE_LIEN_ADRESSE_EMAIL} »`);
    expect(section).toMatch(/changez d'adresse[^.]*« Réglages »[^.]*corrigez aussi la fiche d'instance/i);
    // Les limites sont celles que le produit applique.
    expect(DUREE_DE_VIE_CODE_SECONDES).toBe(15 * 60);
    expect(section).toMatch(/valable quinze minutes/i);
    expect(PLAFOND_CODES_PAR_HEURE).toBe(5);
    expect(section).toMatch(/cinq codes au plus[^.]*heure/i);
    expect(section).toMatch(/même appareil[^.]*même navigateur/i);
    expect(section).toMatch(/même façon[^.]*faute de frappe ne s'y voit pas/i);
  });
});
