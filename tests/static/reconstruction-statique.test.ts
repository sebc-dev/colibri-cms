/**
 * Ticket 01 du change 024 — La commande de reconstruction produit le site public depuis le seul dépôt
 * (openspec/changes/024-reconstruire-le-site-sans-le-cms/tickets/01-*.md).
 *
 * Le banc (`scripts/batir-site-jetable.mjs`) joue `npm run reconstruire` pour de vrai, dans un clone git
 * d'un dépôt composé depuis une fixture, sans compte ni clé dans l'environnement, et consigne l'issue dans
 * `.wrangler/reconstruction/<fixture>/resultat.json`. Les tests jugent ces vrais fichiers et les comparent
 * à ceux de la construction ordinaire du même contenu (`.wrangler/site-jetable*`). Aucun faux.
 */
import { describe, it, expect } from 'vitest';
import gitignore from '../../.gitignore?raw';
import manifeste from '../../package.json';

interface Resultat {
  readonly code: number | null;
  readonly sortie: string;
  readonly fichiers: readonly string[] | null;
  /**
   * Ticket 06 : les réglages de Node que le banc a posés avant de jouer la commande (`poses`, vide si aucun)
   * et ceux que le processus de la construction a reçus (`recus`, relevés par un module préchargé).
   */
  readonly reglagesNode?: { readonly poses: string; readonly recus: string | null };
}

const RESULTATS = import.meta.glob<string>('/.wrangler/reconstruction/*/resultat.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const PAGES_RECONSTRUITES = import.meta.glob<string>('/.wrangler/reconstruction/*/clone/site-reconstruit/**/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const PAGES_ORDINAIRES = import.meta.glob<string>('/.wrangler/site-jetable*/client/**/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const PAGES_DECLAREES = import.meta.glob<string>('/tests/static/fixtures/*/content/pages/*/page.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function resultat(fixture: string): Resultat {
  const brut = Object.entries(RESULTATS).find(([chemin]) => chemin === `/.wrangler/reconstruction/${fixture}/resultat.json`)?.[1];
  expect(brut, `reconstruction « ${fixture} » absente : lancer \`node scripts/batir-site-jetable.mjs\``).toBeDefined();
  return JSON.parse(brut ?? '{}') as Resultat;
}

/** Le HTML de la page d'un site, par son chemin dans le dossier (`index.html`, `tarifs/index.html`…). */
function pageReconstruite(fixture: string, chemin: string): string | undefined {
  return PAGES_RECONSTRUITES[`/.wrangler/reconstruction/${fixture}/clone/site-reconstruit/${chemin}`];
}
function pageOrdinaire(fixture: string, chemin: string): string | undefined {
  return PAGES_ORDINAIRES[`/.wrangler/${fixture}/client/${chemin}`];
}

/** Les pages déclarées par le contenu d'une fixture, en chemins de pages bâties. */
function pagesDeclarees(fixture: string): string[] {
  const motif = new RegExp(`^/tests/static/fixtures/${fixture}/content/pages/([^/]+)/page\\.json$`);
  return Object.keys(PAGES_DECLAREES)
    .map((chemin) => motif.exec(chemin)?.[1])
    .filter((nom): nom is string => nom !== undefined)
    .map((nom) => (nom === 'accueil' ? 'index.html' : `${nom}/index.html`));
}

function formulaireDe(html: string | undefined): string | undefined {
  return /<form[\s\S]*?<\/form>/.exec(html ?? '')?.[0];
}

describe('la commande de reconstruction, jouée dans un clone du dépôt du client', () => {
  it('SC-01a — sans compte ni clé, la commande aboutit et le dossier porte une page pour chaque page déclarée', () => {
    expect(manifeste.scripts, 'script `reconstruire` absent de package.json').toHaveProperty('reconstruire');
    const issue = resultat('site-jetable');
    const declarees = pagesDeclarees('site-jetable');

    expect(issue.code, issue.sortie).toBe(0);
    expect(declarees.length).toBeGreaterThan(0);
    for (const chemin of declarees) {
      expect(pageReconstruite('site-jetable', chemin), `page ${chemin} absente du dossier produit`).toBeDefined();
    }
  });

  it('SC-01a — le dossier produit, `site-reconstruit/`, est ignoré par git', () => {
    const lignes = gitignore.split('\n').map((ligne) => ligne.trim());

    expect(lignes.some((ligne) => ligne === '/site-reconstruit/' || ligne === 'site-reconstruit/')).toBe(true);
  });

  it('SC-01b — chaque page reconstruite porte les textes publiés de cette page', () => {
    const accueil = pageReconstruite('site-jetable', 'index.html');

    expect(accueil, 'page d’accueil absente du dossier produit').toBeDefined();
    expect(accueil).toContain('Titre riche');
    expect(accueil).toContain('Un paragraphe avec <strong>gras</strong>');
    expect(accueil).toContain('première puce');
    expect(accueil).toContain('seconde puce');
    expect(pageReconstruite('site-jetable', 'tarifs/index.html')).toContain('&lt;i&gt;Tarifs&lt;/i&gt;');
  });

  it('SC-01c — chaque page reconstruite pose les mêmes images aux mêmes emplacements, avec leur description', () => {
    const issue = resultat('site-jetable-images');
    const galerie = pageReconstruite('site-jetable-images', 'galerie-longue/index.html');
    const ordinaire = pageOrdinaire('site-jetable-images', 'galerie-longue/index.html');

    expect(issue.code, issue.sortie).toBe(0);
    expect(galerie, 'page « galerie-longue » absente du dossier produit').toBeDefined();
    expect(galerie).toContain('alt="Image de tête"');
    const balises = (html: string | undefined): string[] => html?.match(/<img\b[^>]*>/g) ?? [];
    expect(balises(galerie).length).toBeGreaterThan(40);
    expect(balises(galerie)).toEqual(balises(ordinaire));
  });

  it('SC-01d — une image posée sans octets sur la branche des images : la reconstruction s’arrête en la nommant et ne produit aucun site', () => {
    const issue = resultat('site-jetable-image-manquante');

    expect(issue.code).not.toBe(0);
    expect(issue.code).not.toBeNull();
    expect(issue.sortie).toContain('sans-octets');
    expect(issue.fichiers, 'aucun dossier `site-reconstruit/`, pas même celui d’une passe précédente').toBeNull();
  });

  it('SC-01e — la reconstruction et la construction ordinaire du même dépôt donnent le même contenu pour chaque page', () => {
    for (const fixture of ['site-jetable', 'site-jetable-images']) {
      const declarees = pagesDeclarees(fixture);

      expect(declarees.length).toBeGreaterThan(0);
      for (const chemin of declarees) {
        const reconstruite = pageReconstruite(fixture, chemin);
        expect(reconstruite, `${fixture} : page ${chemin} absente du dossier produit`).toBeDefined();
        expect(reconstruite, `${fixture} : page ${chemin} différente`).toBe(pageOrdinaire(fixture, chemin));
      }
    }
  });

  it('SC-01f — la page reconstruite porte le formulaire de devis, avec ses choix et ses prix', () => {
    const formulaire = formulaireDe(pageReconstruite('site-jetable', 'contact/index.html'));

    expect(formulaire, 'aucun formulaire sur la page « contact » reconstruite').toBeDefined();
    expect(formulaire).toContain('data-formulaire="devis-piege"');
    expect(formulaire).toContain('data-prix="1050"');
    expect(formulaire).toContain('10,50 €');
    expect(formulaire).toBe(formulaireDe(pageOrdinaire('site-jetable', 'contact/index.html')));
  });

  it('SC-01g — le dossier produit ne porte ni page de l’administration ni programme qui reçoit une demande', () => {
    const fichiers = resultat('site-jetable').fichiers;

    expect(fichiers, 'aucun dossier `site-reconstruit/` produit').not.toBeNull();
    expect(fichiers).toContain('index.html');
    for (const chemin of fichiers ?? []) {
      expect(chemin, 'page de l’administration').not.toMatch(/(^|\/)admin(\/|$)/);
      expect(chemin, 'programme du Worker').not.toMatch(/(^|\/)(_worker\.js|server|api)(\/|\.|$)|wrangler/);
    }
  });

  it('SC-06b — la construction reçoit la préférence IPv4 pour localhost, sans aucun réglage de Node posé avant', () => {
    const reglages = resultat('site-jetable').reglagesNode;

    expect(reglages, 'le banc ne consigne pas les réglages de Node reçus').toBeDefined();
    expect(reglages?.poses).toBe('');
    expect(reglages?.recus ?? '').toContain('--dns-result-order=ipv4first');
  });

  it('SC-06b — la construction garde les réglages de Node déjà posés par celui qui lance la commande', () => {
    const reglages = resultat('site-jetable-images').reglagesNode;

    expect(reglages, 'le banc ne consigne pas les réglages de Node reçus').toBeDefined();
    expect(reglages?.poses, 'le banc doit poser un réglage avant de lancer la commande').not.toBe('');
    expect(reglages?.recus ?? '').toContain(reglages?.poses ?? '\u0000');
    expect(reglages?.recus ?? '').toContain('--dns-result-order=ipv4first');
  });
});
