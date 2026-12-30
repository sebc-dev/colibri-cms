/**
 * Issue #496 — ce que `scripts/livraison.mjs` branche sur le vrai poste : le disque interrogé par
 * `controler` et le lanceur en flux. `workerd` n'a ni ce disque ni ces commandes : tout est joué pour de
 * vrai par `scripts/batir-site-jetable.mjs` (pretest), sur un dossier temporaire, et consigné dans
 * `.wrangler/livraison-au-poste/resultat.json`. Le test juge ce résultat.
 */
import { describe, it, expect } from 'vitest';

interface Resultat {
  readonly superUtilisateur: boolean;
  readonly controler: Record<string, { code: number | null; stdout: string; stderr: string }>;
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

  it('un droit refusé par le disque est dit, jamais pris pour une absence', () => {
    const { superUtilisateur, controler } = lire();
    expect(superUtilisateur, 'le banc se joue sous un compte ordinaire : aucun droit ne se refuse au super-utilisateur').toBe(false);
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
