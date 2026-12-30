/**
 * Issue #482 — le geste `controler` lit le dépôt avec git (fichiers suivis, historique, anciennes
 * versions). Quand git manque sur le poste, à la première commande comme à n'importe quelle suivante,
 * le geste échoue en nommant la commande, puis dit une seule fois que rien n'a été écrit. Aucun git
 * n'est lancé ici : les deux lanceurs sont des doubles.
 */
import { describe, it, expect } from "vitest";
import type { SortieDeCommande } from "../../src/platform/instance/plateforme-de-livraison.ts";

type Lanceur = (commande: string, args: string[]) => Promise<SortieDeCommande>;
type LanceurEnFlux = (commande: string, args: string[]) => Promise<SortieDeCommande & { morceaux: Uint8Array[] }>;
type Acces = Record<string, (...args: string[]) => unknown>;

interface Outils {
  lecturesDuDepot: (executer: Lanceur, executerEnFlux: LanceurEnFlux) => Acces;
  principal: (
    argv: string[],
    acces: Acces,
    sortie: { log: (m: string) => void; error: (m: string) => void },
  ) => Promise<number>;
}

const INSTANCE = JSON.stringify({
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: "boulangerie-martin/site",
  compteCloudflare: "fedcba9876543210fedcba9876543210",
});

const SHA = "1".repeat(40);
const ENREGISTREMENT = ["aaa1111", "Auteur", "a@exemple.test", "Poseur", "p@exemple.test", "message\n"].join("\0") + "\0";
const OBJET = new TextEncoder().encode(`${SHA} blob 6\ntexte\n\n`);

const MESSAGE = "La commande « git » est introuvable sur ce poste ; l'installer, puis relancer. Rien n'a été écrit.";

const ABSENTE: SortieDeCommande = { code: 1, stdout: "", stderr: "spawn git ENOENT", introuvable: true };
const reussie = (stdout: string): SortieDeCommande => ({ code: 0, stdout, stderr: "" });

/** Les commandes git du geste, reconnues à un argument qui leur est propre, avec leur réponse sur un dépôt sain. */
const REPONSES: Record<string, SortieDeCommande> = {
  "ls-files": reussie("instance.json\0"),
  "--is-inside-work-tree": reussie("true\n"),
  "for-each-ref": reussie("refs/heads/main\n"),
  "--verify": reussie(`${SHA}\n`),
  log: reussie(ENREGISTREMENT),
  "rev-list": reussie(`${SHA} notes.md\n`),
  "cat-file": reussie(""),
};

/** Joue `controler` sur un dépôt sain ; `surcharge` remplace la réponse des commandes désignées. */
async function jouer(surcharge: Record<string, SortieDeCommande>, proscrits: string[] = ["agence-fictive"]) {
  const { lecturesDuDepot, principal } = (await import("../../scripts/livraison.mjs")) as unknown as Outils;
  const reponses = { ...REPONSES, ...surcharge };
  const lancees: string[] = [];
  const repondre = (commande: string, args: string[]): SortieDeCommande => {
    const cle = Object.keys(reponses).find((c) => args.includes(c));
    if (commande !== "git" || cle === undefined) throw new Error(`commande inattendue : ${commande} ${args.join(" ")}`);
    lancees.push(cle);
    return reponses[cle] ?? ABSENTE;
  };
  const ecritures: string[] = [];
  const acces: Acces = {
    lire: () => INSTANCE,
    ecrire: (chemin) => ecritures.push(chemin),
    ...lecturesDuDepot(
      async (commande, args) => repondre(commande, args),
      async (commande, args) => {
        const sortie = repondre(commande, args);
        return { ...sortie, morceaux: sortie.code === 0 ? [OBJET] : [] };
      },
    ),
  };
  const dit: string[] = [];
  const erreurs: string[] = [];
  const argv = ["controler", "/depot", ...(proscrits.length > 0 ? ["--proscrire", proscrits.join(",")] : [])];
  const code = await principal(argv, acces, { log: (m) => dit.push(m), error: (m) => erreurs.push(m) });
  return { code, dit, erreurs, lancees, ecritures };
}

describe("le geste controler — git introuvable sur le poste", () => {
  it("git présent : le dépôt sain est accepté, chaque lecture faite", async () => {
    const issue = await jouer({});
    expect(issue).toMatchObject({ code: 0, dit: ["Le fichier d’instance est prêt."], erreurs: [] });
    expect(issue.lancees).toEqual(["ls-files", "--is-inside-work-tree", "for-each-ref", "log", "rev-list", "cat-file"]);
  });

  it.each([
    ["les fichiers suivis", "ls-files", {}],
    ["l'historique, première question", "--is-inside-work-tree", {}],
    ["l'historique, branches", "for-each-ref", {}],
    ["l'historique, dépôt sans branche", "--verify", { "for-each-ref": reussie("") }],
    ["l'historique, enregistrements", "log", {}],
    ["les anciennes versions, liste", "rev-list", {}],
    ["les anciennes versions, contenus", "cat-file", {}],
  ])("git introuvable en lisant %s (%s) : la commande, puis la seule phrase sur ce qui n'a pas été écrit", async (_cas, manquante, surcharge) => {
    const issue = await jouer({ ...surcharge, [manquante]: ABSENTE });

    expect(issue.erreurs).toEqual([MESSAGE]);
    expect(issue.code).toBe(1);
    expect(issue.dit).toEqual([]);
    expect(issue.ecritures).toEqual([]);
    // Le geste s'arrête là : aucune autre commande n'est tentée.
    expect(issue.lancees.at(-1)).toBe(manquante);
  });

  it("git introuvable sans identifiant désigné : le même message", async () => {
    const issue = await jouer({ "ls-files": ABSENTE }, []);
    expect(issue).toMatchObject({ code: 1, erreurs: [MESSAGE] });
  });

  it.each([
    ["log", "historique : illisible : l’historique du dépôt n’a pas pu être contrôlé"],
    ["cat-file", "anciennes versions : illisibles : les anciennes versions des fichiers n’ont pas pu être contrôlées"],
  ])("git présent mais %s en échec : le refus de lecture est gardé, sans dire la commande introuvable", async (enEchec, refus) => {
    const issue = await jouer({ [enEchec]: { code: 128, stdout: "", stderr: "fatal" } });
    expect(issue).toMatchObject({ code: 1, erreurs: [refus] });
  });
});
