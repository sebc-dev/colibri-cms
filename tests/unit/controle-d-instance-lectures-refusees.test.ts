/**
 * Issue #472 — caractérisation du geste `controler` avant de le découper : l'ordre des lectures, l'ordre
 * et le texte exact des refus, et ce qui est dit d'une lecture dont l'erreur ne porte aucun code. Accès doublés.
 */
import { describe, it, expect } from "vitest";

type Acces = Record<string, (...args: string[]) => unknown>;
interface Livraison {
  controler: (
    depot: string,
    acces: Acces,
    sortie?: { log: (m: string) => void; error: (m: string) => void },
    proscrits?: string[],
  ) => Promise<{ code: number; refus: { champ: string; motif: string }[] }>;
}

const PROSCRIT = "agence-fictive";
const INSTANCE = JSON.stringify({
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: "boulangerie-martin/site",
});

const echouer = (erreur: unknown) => () => {
  throw erreur;
};

/** Joue `controler` et relève, dans l'ordre, chaque accès demandé et chaque ligne dite. */
async function jouer(acces: Acces, proscrits?: string[]) {
  const { controler } = (await import("../../scripts/livraison.mjs")) as unknown as Livraison;
  const demandes: string[] = [];
  const dit: string[] = [];
  const suivis = Object.fromEntries(
    Object.entries(acces).map(([nom, fonction]) => [
      nom,
      (...args: string[]) => {
        demandes.push(`${nom} ${args.join(" ")}`);
        return fonction(...args);
      },
    ]),
  );
  const sortie = { log: (m: string) => dit.push(`dit ${m}`), error: (m: string) => dit.push(`refus ${m}`) };
  return { issue: await controler("/depot", suivis, sortie, proscrits), demandes, dit };
}

describe("le geste controler — ordre et texte des refus", () => {
  it("chaque lecture est faite une fois, dans l'ordre, et chaque refus est dit dans l'ordre des lectures", async () => {
    const { issue, demandes, dit } = await jouer(
      {
        lire: (chemin) => {
          if (chemin.endsWith("instance.json")) return INSTANCE;
          if (chemin.endsWith("ferme.md")) throw Object.assign(new Error("refus"), { code: "EACCES" });
          return `Fait par ${PROSCRIT}`;
        },
        lister: () => ["lu.md", "ferme.md"],
        historique: echouer(new Error("git log")),
        anciennesVersions: echouer(new Error("git cat-file")),
      },
      [PROSCRIT],
    );

    expect(demandes).toEqual([
      "lire /depot/instance.json utf8",
      "lister /depot",
      "lire /depot/lu.md utf8",
      "lire /depot/ferme.md utf8",
      "historique /depot",
      "anciennesVersions /depot",
    ]);
    const attendus = [
      { champ: "compteCloudflare", motif: "champ manquant" },
      { champ: "ferme.md", motif: "illisible : le fichier n’a pas pu être contrôlé (EACCES)" },
      { champ: "lu.md", motif: `contient l'identifiant désigné « ${PROSCRIT} »` },
      { champ: "historique", motif: "illisible : l’historique du dépôt n’a pas pu être contrôlé" },
      { champ: "anciennes versions", motif: "illisibles : les anciennes versions des fichiers n’ont pas pu être contrôlées" },
    ];
    expect(issue).toEqual({ code: 1, refus: attendus });
    expect(dit).toEqual(attendus.map(({ champ, motif }) => `refus ${champ} : ${motif}`));
  });

  it.each([
    ["une erreur sans code", new Error("lecture impossible")],
    ["une valeur levée qui n'est pas une erreur", null],
  ])("%s : le fichier est refusé, l'erreur dite inconnue", async (_cas, erreur) => {
    const { issue } = await jouer({
      lire: (chemin) => (chemin.endsWith("instance.json") ? INSTANCE : echouer(erreur)()),
      lister: () => ["a.md"],
      anciennesVersions: () => [],
    });
    expect(issue.refus.at(-1)).toEqual({
      champ: "a.md",
      motif: "illisible : le fichier n’a pas pu être contrôlé (erreur inconnue)",
    });
  });

  it("sans le moyen de lire, le geste est un défaut d'appel, avant tout autre accès", async () => {
    const { controler } = (await import("../../scripts/livraison.mjs")) as unknown as Livraison;
    const demandes: string[] = [];
    await expect(controler("/depot", { lister: () => demandes.push("lister") })).rejects.toThrow(
      new TypeError("accès fichiers : « lire » manquant"),
    );
    expect(demandes).toEqual([]);
  });

  it("une liste des fichiers qui échoue n'est pas un refus : l'erreur remonte telle quelle", async () => {
    const erreur = new Error("défaut");
    await expect(jouer({ lire: () => INSTANCE, lister: echouer(erreur) })).rejects.toBe(erreur);
  });

  it("sans sortie, le verdict est rendu de la même façon", async () => {
    const { controler } = (await import("../../scripts/livraison.mjs")) as unknown as Livraison;
    const { refus } = await controler("/depot", { lire: () => INSTANCE });
    expect(refus.map((r) => r.champ)).toEqual(["compteCloudflare", "fichiers versionnés", "anciennes versions"]);
  });
});
