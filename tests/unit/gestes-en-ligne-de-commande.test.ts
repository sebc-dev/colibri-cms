/**
 * Issue #472 — caractérisation de `principal`, le point d'entrée de l'outil de livraison, avant de le
 * découper : l'aiguillage de chaque geste, l'usage exact rendu sur des arguments invalides, et le message
 * exact de chaque emplacement d'inventaire refusé. Aucune commande n'est lancée : tout est doublé.
 */
import { describe, it, expect } from "vitest";

interface Reponse {
  code: number;
  stdout: string;
  stderr: string;
  introuvable?: boolean;
}
type Principal = (
  argv: string[],
  acces: Record<string, unknown>,
  sortie: { log: (m: string) => void; error: (m: string) => void },
) => Promise<number>;

const INSTANCE = JSON.stringify({
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: "boulangerie-martin/site",
  compteCloudflare: "fedcba9876543210fedcba9876543210",
});
const CLIENT = "martin@boulangerie-martin.example";

async function principal(): Promise<Principal> {
  return ((await import("../../scripts/livraison.mjs")) as unknown as { principal: Principal }).principal;
}

/** Joue une ligne de commande ; `repondre` rend la réponse de chaque commande. Relève les commandes et ce qui est dit. */
async function jouer(argv: string[], repondre: (args: string[]) => Partial<Reponse> = () => ({})) {
  const lancees: { ligne: string; env: unknown }[] = [];
  const dit: string[] = [];
  const erreurs: string[] = [];
  const executer = (commande: string, args: string[], env: unknown): Promise<Reponse> => {
    lancees.push({ ligne: [commande, ...args].join(" "), env });
    return Promise.resolve({ code: 0, stdout: "", stderr: "", ...repondre(args) });
  };
  const jouerLaLigne = await principal();
  const code = await jouerLaLigne(
    argv,
    { lire: () => INSTANCE, executer, ecrire: () => undefined },
    { log: (m) => dit.push(m), error: (m) => erreurs.push(m) },
  );
  return { code, dit, erreurs, lancees };
}

const USAGE = "usage : livraison.mjs controler|base|semer|inventaire|depot <dépôt> [adresse | --proscrire a,b,…]";
const USAGE_SEMER = "usage : livraison.mjs semer <dépôt> <adresse>";
const USAGE_INVENTAIRE = "usage : livraison.mjs inventaire <dépôt> <adresse du client> --sortie <dossier>";
const USAGE_CONTROLER = "usage : livraison.mjs controler <dépôt> [--proscrire a,b,…]";
const USAGE_DEPOT =
  "usage : livraison.mjs depot <dépôt> --version <étiquette> [--instance <fichier>] (--instance attend un fichier ; il est facultatif sur un dépôt déjà préparé)";

describe("l'outil en ligne de commande — arguments invalides", () => {
  it.each<[string, string[], string]>([
    ["aucun geste", [], USAGE],
    ["geste inconnu", ["publier", "/depot"], USAGE],
    ["controler sans dépôt", ["controler"], USAGE],
    ["controler, dépôt vide", ["controler", ""], USAGE],
    ["base sans dépôt", ["base"], USAGE],
    ["semer sans dépôt", ["semer"], USAGE_SEMER],
    ["semer sans adresse", ["semer", "/depot"], USAGE_SEMER],
    ["inventaire sans dépôt", ["inventaire"], USAGE_INVENTAIRE],
    ["inventaire, dépôt vide", ["inventaire", "", CLIENT, "--sortie", "/ailleurs"], USAGE_INVENTAIRE],
    ["inventaire, dossier vide", ["inventaire", "/depot", CLIENT, "--sortie", ""], USAGE_INVENTAIRE],
    ["controler, option inconnue", ["controler", "/depot", "--autre"], USAGE_CONTROLER],
    ["controler, liste vide", ["controler", "/depot", "--proscrire", " , "], "--proscrire attend une liste non vide : --proscrire a,b,…"],
    ["depot sans dépôt", ["depot"], USAGE_DEPOT],
    ["depot sans version", ["depot", "/depot"], USAGE_DEPOT],
    ["depot, dépôt remplacé par une option", ["depot", "--version", "v1"], USAGE_DEPOT],
  ])("%s : le code 2 et l'usage, rien de lancé", async (_cas, argv, usage) => {
    expect(await jouer(argv)).toEqual({ code: 2, dit: [], erreurs: [usage], lancees: [] });
  });
});

describe("l'outil en ligne de commande — chaque geste rend son propre code", () => {
  it("base : la base déjà là est dite, code 0", async () => {
    const issue = await jouer(["base", "/depot"], () => ({ stdout: '[{"name":"colibri"}]' }));
    expect(issue).toMatchObject({ code: 0, erreurs: [], dit: ["La base colibri existe déjà dans ce compte ; rien n'a été créé."] });
    expect(issue.lancees.map((c) => c.ligne)).toEqual(["wrangler d1 list --json"]);
  });

  it("base : la liste illisible est un refus, code 1", async () => {
    const issue = await jouer(["base", "/depot"], () => ({ stdout: "x" }));
    expect(issue).toMatchObject({ code: 1, dit: [] });
    expect(issue.erreurs).toHaveLength(1);
  });

  it("semer : l'adresse passée est celle qui est inscrite, code 0", async () => {
    const issue = await jouer(["semer", "/depot", "a@exemple.fr"], () => ({ stdout: '[{"success":true,"results":[]}]' }));
    expect(issue).toMatchObject({ code: 0, erreurs: [], dit: ["L'adresse a@exemple.fr est maintenant l'adresse autorisée."] });
    expect(issue.lancees).toHaveLength(2);
  });

  it("semer : une adresse vide est donnée au geste, qui la refuse, code 1", async () => {
    const issue = await jouer(["semer", "/depot", ""]);
    expect(issue).toEqual({ code: 1, dit: [], erreurs: ["Cette adresse n'est pas bien formée ; rien n'a été écrit."], lancees: [] });
  });

  it.each([
    ["base", ["base", "/depot"]],
    ["semer", ["semer", "/depot", "a@exemple.fr"]],
  ])("%s sans moyen de lancer une commande : un défaut d'appel", async (_geste, argv) => {
    const jouerLaLigne = await principal();
    const muette = { log: () => undefined, error: () => undefined };
    await expect(jouerLaLigne(argv, { lire: () => INSTANCE }, muette)).rejects.toThrow(
      new TypeError("accès : « lire » et « executer » requis"),
    );
  });
});

describe("l'outil en ligne de commande — l'emplacement de l'inventaire", () => {
  const ARGV = ["inventaire", "/depot", CLIENT, "--sortie", "/ailleurs"];
  const inverifiable = (raison: string) =>
    `Impossible de vérifier que l'emplacement « /ailleurs » est hors de tout dépôt versionné (git : ${raison}) ; l'inventaire n'a pas été écrit.`;
  const DANS_UN_DEPOT =
    "L'emplacement « /ailleurs » est dans un dépôt versionné : l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt ; l'inventaire n'a pas été écrit.";
  const ABSENT = "L'emplacement « /ailleurs » n'existe pas (aucun dossier n'est créé) ; l'inventaire n'a pas été écrit.";
  const PAS_UN_DOSSIER = "L'emplacement « /ailleurs » n'est pas un dossier ; l'inventaire n'a pas été écrit.";
  const INTERDIT = "L'emplacement « /ailleurs » n'est pas accessible (droit d'accès refusé) ; l'inventaire n'a pas été écrit.";

  it.each<[string, Partial<Reponse>, string]>([
    [
      "git introuvable, avant toute lecture de sa réponse",
      { stdout: "true\n", introuvable: true },
      "La commande « git » est introuvable sur ce poste ; l'installer, puis relancer. L'inventaire n'a pas été écrit.",
    ],
    ["dans un dépôt", { stdout: "true\n", stderr: "avertissement : not a git repository" }, DANS_UN_DEPOT],
    ["absent", { code: 128, stderr: "fatal: cannot change to '/ailleurs': No such file or directory" }, ABSENT],
    ["un fichier", { code: 128, stderr: "fatal: cannot change to '/ailleurs': Not a directory" }, PAS_UN_DOSSIER],
    ["interdit", { code: 128, stderr: "fatal: cannot change to '/ailleurs': Permission denied" }, INTERDIT],
    [
      "interdit, sous un nom qui dit autre chose",
      { code: 128, stderr: "fatal: cannot change to '/No such file or directory': Permission denied\n" },
      INTERDIT,
    ],
    [
      "git n'entre pas dans le dossier, pour une autre raison",
      { code: 128, stderr: "fatal: cannot change to '/not a git repository': File name too long" },
      inverifiable("fatal: cannot change to '/not a git repository': File name too long"),
    ],
    ["dans un dossier de git", { stdout: "false\n" }, inverifiable("réponse inattendue")],
    ["git réussit en disant « pas un dépôt »", { stderr: "fatal: not a git repository" }, inverifiable("fatal: not a git repository")],
    ["git échoue en disant « true »", { code: 1, stdout: "true\n" }, inverifiable("réponse inattendue")],
    ["git refuse, sur plusieurs lignes", { code: 128, stderr: "\nfatal: dubious ownership\nsuite" }, inverifiable("fatal: dubious ownership")],
  ])("%s : le refus exact, code 1, une seule question posée à git", async (_cas, reponse, message) => {
    expect(await jouer(ARGV, () => reponse)).toEqual({
      code: 1,
      dit: [],
      erreurs: [message],
      lancees: [{ ligne: "git -C /ailleurs rev-parse --is-inside-work-tree", env: { LC_ALL: "C" } }],
    });
  });

  it("sans moyen de lancer une commande : un défaut d'appel", async () => {
    const jouerLaLigne = await principal();
    const muette = { log: () => undefined, error: () => undefined };
    await expect(jouerLaLigne(ARGV, { lire: () => INSTANCE }, muette)).rejects.toThrow(
      new TypeError("accès : « executer » requis"),
    );
  });

  it("hors de tout dépôt : le geste se joue avec l'adresse et le dépôt passés", async () => {
    const jouerLaLigne = await principal();
    const erreurs: string[] = [];
    const lus: string[] = [];
    const code = await jouerLaLigne(
      ARGV,
      {
        lire: (chemin: string) => {
          lus.push(chemin);
          return "{}";
        },
        executer: () => Promise.resolve({ code: 128, stdout: "", stderr: "fatal: not a git repository" }),
        ecrire: () => undefined,
      },
      { log: () => undefined, error: (m) => erreurs.push(m) },
    );
    expect(code).toBe(1);
    expect(lus).toEqual(["/depot/instance.json"]);
    expect(erreurs).toEqual(["instance.json : le champ domain doit être un nom de domaine, sans schéma ni chemin."]);
  });
});
