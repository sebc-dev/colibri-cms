/**
 * Issues #496, #500 et #503 — ce que `scripts/livraison.mjs` branche sur le vrai poste : le disque interrogé par
 * ses gestes et le lanceur en flux. `workerd` n'a ni ce disque ni ces commandes : tout est joué pour de
 * vrai par `scripts/batir-site-jetable.mjs` (pretest), sur un dossier temporaire, et consigné dans
 * `.wrangler/livraison-au-poste/resultat.json`. Le test juge ce résultat.
 */
import { describe, it, expect, type TestContext } from 'vitest';

interface Issue {
  readonly code: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

interface Resultat {
  readonly superUtilisateur: boolean;
  readonly controler: Record<string, Issue>;
  readonly base: Record<string, Issue>;
  readonly semer: Record<string, Issue>;
  readonly emplacementDeLInventaire: Record<string, Issue>;
  readonly ecriture: Record<'neuf' | 'remplace' | 'refuse', { erreur: string | null; presents: string[] }> & { texte: string; droits: string };
  readonly lanceurEnFlux: Record<string, { code: number; stdout: string; stderr: string; introuvable?: boolean; octets: number[] }>;
}

const RESULTAT = import.meta.glob<string>('/.wrangler/livraison-au-poste/resultat.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function lire(): Resultat {
  const valeurs = Object.values(RESULTAT);
  expect(valeurs.length, 'relevé absent : lancer `node scripts/batir-site-jetable.mjs`').toBe(1);
  return JSON.parse(valeurs[0]) as Resultat;
}

const refus = (message: string) => ({ code: 1, stdout: '', stderr: `${message} Rien n'a été écrit.\n` });

/** Le relevé, pour juger un droit refusé ; sous le super-utilisateur, le cas n'est ni vert ni rouge : il est sauté, motif dit. */
function lireSiUnDroitSeRefuse({ skip }: TestContext): Resultat {
  const releve = lire();
  skip(releve.superUtilisateur, "NON JUGÉ : le banc a été joué par le super-utilisateur, à qui aucun droit ne se refuse ; le rejouer sous un compte ordinaire");
  return releve;
}

describe('controler interroge le vrai disque', () => {
  it.each([
    ['vide', "Le chemin « vide » n'est pas un dépôt versionné."],
    ['absent', "Le dossier « absent » n'existe pas."],
    ['fichier', "Le chemin « fichier » n'est pas un dépôt versionné."],
    ['sain/.git', "Le dossier « sain/.git » n'est pas la copie de travail d'un dépôt versionné ; désigner un clone du dépôt."],
    ['sans-instance', "Le fichier « instance.json » attendu dans « sans-instance » n'a pas pu être lu (fichier introuvable)."],
  ])('%s : le message dit la cause', (chemin, message) => {
    expect(lire().controler[chemin]).toEqual(refus(message));
  });

  it.each([
    ['porte-head', 'un fichier HEAD est là'],
    ['git-perdu', 'un lien « .git » qui ne mène nulle part est là'],
    ['lien', "la marque n'est visible qu'en suivant le lien"],
  ])('%s : %s, la raison de git est rendue, jamais « pas un dépôt »', (chemin) => {
    const issue = lire().controler[chemin];
    expect(issue).toMatchObject({ code: 1, stdout: '' });
    expect(issue.stderr).toMatch(new RegExp(`^Le chemin « ${chemin} » n'a pas pu être lu comme un dépôt versionné \\(fatal: .+\\)\\. Rien n'a été écrit\\.\\n$`));
  });

  it('un droit refusé par le disque est dit, jamais pris pour une absence', (contexte) => {
    const { controler } = lireSiUnDroitSeRefuse(contexte);
    expect(controler['instance-fermee']).toEqual(
      refus("Le fichier « instance.json » attendu dans « instance-fermee » n'a pas pu être lu (droit de lecture refusé)."),
    );
    expect(controler.ferme.code).toBe(1);
    expect(controler.ferme.stderr).toMatch(/^Le chemin « ferme » n'a pas pu être lu comme un dépôt versionné \(fatal: .+\)\. Rien n'a été écrit\.\n$/);
  });

  it('un dépôt sain est jugé prêt', () => {
    expect(lire().controler.sain).toEqual({ code: 0, stdout: 'Le fichier d’instance est prêt.\n', stderr: '' });
  });
});

describe.each(['base', 'semer'] as const)('%s, sans fichier d’instance lisible sur le vrai disque', (geste) => {
  const nonLu = (chemin: string, raison: string) =>
    refus(`Le fichier « instance.json » attendu dans « ${chemin} » n'a pas pu être lu (${raison}).`);

  it.each([
    ['vide', 'fichier introuvable'],
    ['absent', 'fichier introuvable'],
    ['fichier', "le chemin désigné n'est pas un dossier"],
  ])('%s : le message dit la cause', (chemin, raison) => {
    expect(lire()[geste][chemin]).toEqual(nonLu(chemin, raison));
  });

  it('un droit de lecture refusé est dit', (contexte) => {
    expect(lireSiUnDroitSeRefuse(contexte)[geste]['instance-fermee']).toEqual(nonLu('instance-fermee', 'droit de lecture refusé'));
  });
});

describe('inventaire juge le vrai emplacement', () => {
  const refuse = (message: string) => ({ code: 1, stdout: '', stderr: `${message} ; l'inventaire n'a pas été écrit.\n` });

  it.each([
    ['absent', "L'emplacement « absent » n'existe pas (aucun dossier n'est créé)"],
    ['fichier', "L'emplacement « fichier » n'est pas un dossier"],
  ])('%s : le message dit la cause', (chemin, message) => {
    expect(lire().emplacementDeLInventaire[chemin]).toEqual(refuse(message));
  });

  it("un dossier interdit est dit inaccessible, jamais absent", (contexte) => {
    expect(lireSiUnDroitSeRefuse(contexte).emplacementDeLInventaire.ferme).toEqual(
      refuse("L'emplacement « ferme » n'est pas accessible (droit d'accès refusé)"),
    );
  });

  it('un dossier dans un dépôt est refusé', () => {
    expect(lire().emplacementDeLInventaire.sain.stderr).toMatch(/^L'emplacement « sain » est dans un dépôt versionné : /);
  });

  it.each(['arbre-orphelin', 'sous-module-orphelin', 'sous-module-orphelin/sous-dossier'])(
    "%s : son dépôt a disparu, il n'est pas pris pour un dossier hors de tout dépôt",
    (chemin) => {
      const issue = lire().emplacementDeLInventaire[chemin];
      expect(issue).toMatchObject({ code: 1, stdout: '' });
      expect(issue.stderr).toMatch(
        new RegExp(
          `^L'emplacement « ${chemin} », ou un dossier qui le contient, porte la marque d'un dépôt versionné \\(« \\.git » ou « HEAD »\\) que git n'a pas pu lire \\(fatal: not a git repository.*\\) : l'inventaire porte des adresses et ne doit pas y être rangé\\. Désigner un dossier hors de tout dépôt ; l'inventaire n'a pas été écrit\\.\\n$`,
        ),
      );
    },
  );

  it("un dossier interdit en écriture est refusé avant toute lecture, celle du dépôt comprise", (contexte) => {
    const issue = lireSiUnDroitSeRefuse(contexte).emplacementDeLInventaire['lecture-seule'];
    expect(issue).toMatchObject({ code: 1, stdout: '' });
    expect(issue.stderr).toMatch(
      /^L'emplacement « lecture-seule » ne peut pas recevoir le fichier « inventaire-\d{4}-\d\d-\d\d\.md » \(droit d'écriture refusé\) ; l'inventaire n'a pas été écrit\.\n$/,
    );
  });

  it("un dossier hors de tout dépôt est accepté : c'est le dépôt sans instance.json qui arrête le geste", () => {
    expect(lire().emplacementDeLInventaire.vide).toEqual({
      code: 1,
      stdout: '',
      stderr: "Le fichier « instance.json » attendu dans « sans-instance » n'a pas pu être lu (fichier introuvable). L'inventaire n'a pas été écrit.\n",
    });
  });
});

describe("l'inventaire est écrit en entier ou pas du tout, sur le vrai disque", () => {
  it('un fichier neuf, puis le même remplacé : le dernier texte, lisible de son seul propriétaire, et rien à côté', () => {
    const { neuf, remplace, texte, droits } = lire().ecriture;
    const reussi = { erreur: null, presents: ['inventaire.md', 'pris.md'] };
    expect({ neuf, remplace, texte, droits }).toEqual({ neuf: reussi, remplace: reussi, texte: 'second\n', droits: '600' });
  });

  it("une écriture refusée une fois commencée ne laisse aucun fichier partiel", () => {
    expect(lire().ecriture.refuse).toEqual({ erreur: 'EISDIR', presents: ['inventaire.md', 'pris.md'] });
  });
});

describe('le lanceur en flux lance de vraies commandes', () => {
  it("l'entrée est transmise et la sortie rendue octet pour octet ; la clé d'accès n'est pas confiée à la commande", () => {
    const octets = [0xff, 0x00, ...new TextEncoder().encode('é\n'), 0xfe, ...new TextEncoder().encode('oui,false')];
    expect(lire().lanceurEnFlux.octets).toEqual({ code: 0, stdout: '', stderr: '', octets });
  });

  it("le code d'une commande qui échoue est rendu", () => {
    expect(lire().lanceurEnFlux.echec).toEqual({ code: 3, stdout: '', stderr: '', octets: [] });
  });

  it("une commande qui n'a pas lu toute son entrée n'arrête pas l'outil", () => {
    expect(lire().lanceurEnFlux.entreeNonLue).toEqual({ code: 0, stdout: '', stderr: '', octets: [] });
  });

  it('une commande absente du poste est dite introuvable', () => {
    expect(lire().lanceurEnFlux.introuvable).toEqual({
      code: 1,
      stdout: '',
      stderr: 'spawn colibri-commande-absente ENOENT',
      introuvable: true,
      octets: [],
    });
  });
});
