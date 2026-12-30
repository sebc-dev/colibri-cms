/**
 * Issue #500 — un chemin tapé, si long soit-il, reste entier dans les messages de l'outil de livraison, sans ses
 * caractères de contrôle ; la raison d'un échec reste bornée, mais garde son début et sa fin. Tout est doublé.
 */
import { afterEach, describe, it, expect, vi } from "vitest";
import { cheminPourUnMessage, raisonDUneErreur } from "../../src/platform/instance/depot-du-client.ts";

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
const LONG = `/rangement/${"d".repeat(400)}/fin`;

afterEach(() => vi.unstubAllEnvs());

/** Joue `inventaire`, dépôt et emplacement au choix ; la plateforme répond des listes vides. */
async function inventorier(depot: string, dossier: string, surcharge: Record<string, unknown> = {}) {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "factice");
  const { principal } = (await import("../../scripts/livraison.mjs")) as unknown as { principal: Principal };
  const dit: string[] = [];
  const erreurs: string[] = [];
  const ecrits: string[] = [];
  const reponse = (stdout: string) => Promise.resolve({ code: 0, stdout, stderr: "" });
  const code = await principal(
    ["inventaire", depot, "martin@boulangerie-martin.example", "--sortie", dossier],
    {
      lire: () => INSTANCE,
      executer: (commande: string) =>
        commande === "git" ? Promise.resolve({ code: 128, stdout: "", stderr: "fatal: not a git repository" }) : reponse("[]"),
      interroger: (chemin: string) => reponse(chemin.endsWith("/schedules") ? '{"success":true,"result":{"schedules":[]}}' : "[]"),
      ecrire: (chemin: string) => ecrits.push(chemin),
      maintenant: () => new Date("2026-12-30T10:00:00Z"),
      ...surcharge,
    },
    { log: (m) => dit.push(m), error: (m) => erreurs.push(m) },
  );
  return { code, dit, erreurs, ecrits };
}

describe("la ligne « Inventaire écrit »", () => {
  it("les caractères de contrôle du chemin sont remplacés ; le fichier est écrit au chemin tapé", async () => {
    const tape = "/rangement/a\n\u001b[31mb\u0085";
    expect(await inventorier("/depot", tape)).toEqual({
      code: 0,
      dit: ["Inventaire écrit : /rangement/a??[31mb?/inventaire-2026-12-30.md"],
      erreurs: [],
      ecrits: [`${tape}/inventaire-2026-12-30.md`],
    });
  });

  it("un chemin long est dit en entier : la ligne se copie", async () => {
    const issue = await inventorier("/depot", LONG);
    expect(issue.dit).toEqual([`Inventaire écrit : ${LONG}/inventaire-2026-12-30.md`]);
    expect(issue.ecrits).toEqual([`${LONG}/inventaire-2026-12-30.md`]);
  });
});

describe("inventaire — un dépôt au chemin long dont instance.json ne se lit pas", () => {
  it.each([
    ["ENOENT", "fichier introuvable"],
    ["EACCES", "droit de lecture refusé"],
  ])("%s : le chemin est entier et la raison est dite", async (code, raison) => {
    const lire = () => {
      throw Object.assign(new Error(`${code}: lecture impossible, open '${LONG}/instance.json'`), { code });
    };
    expect(await inventorier(LONG, "/rangement", { lire })).toEqual({
      code: 1,
      dit: [],
      erreurs: [`Le fichier « instance.json » attendu dans « ${LONG} » n'a pas pu être lu (${raison}). L'inventaire n'a pas été écrit.`],
      ecrits: [],
    });
  });
});

describe("la raison d'un échec", () => {
  it("jusqu'à 300 caractères, elle est entière ; au-delà, son début et sa fin restent, le milieu est coupé", () => {
    const juste = `d${"x".repeat(298)}f`;
    expect(raisonDUneErreur(juste)).toBe(juste);
    expect(raisonDUneErreur(`${"d".repeat(150)}milieu${"f".repeat(150)}`)).toBe(`${"d".repeat(150)}…${"f".repeat(150)}`);
  });

  it("git n'entre pas dans un dossier au chemin long : la cause, dite en dernier, est gardée", () => {
    const raison = raisonDUneErreur(`fatal: cannot change to '${LONG}': Permission denied\n`);
    expect(raison.startsWith("fatal: cannot change to '/rangement/")).toBe(true);
    expect(raison.endsWith("/fin': Permission denied")).toBe(true);
  });
});

it("un chemin n'est jamais coupé ; ses caractères de contrôle sont remplacés jusqu'au bout", () => {
  expect(cheminPourUnMessage(`${LONG}\u0007`)).toBe(`${LONG}?`);
});
