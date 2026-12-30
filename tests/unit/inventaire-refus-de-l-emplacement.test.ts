/**
 * Issue #503 — l'emplacement que `inventaire` jugeait mal : celui qui porte la marque d'un dépôt que git
 * ne sait plus lire, accepté à tort. Tout est doublé ; le vrai disque est joué par `scripts/batir-site-jetable.mjs`.
 */
import { afterEach, describe, it, expect, vi } from "vitest";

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
const FICHIER = "inventaire-2026-12-30.md";
const HORS_DEPOT = "fatal: not a git repository: /disparu/.git/worktrees/site\nsuite";

const erreurDuDisque = (code: string) => Object.assign(new Error(`${code}: accès impossible`), { code });
const lever = (erreur: Error) => () => {
  throw erreur;
};
/** Un disque où l'emplacement mène à `/reel/rangement` et ne porte que les chemins donnés. */
const disque = (...presents: string[]) => ({
  cheminReel: () => "/reel/rangement",
  existe: (chemin: string) => presents.includes(chemin),
});

afterEach(() => vi.unstubAllEnvs());

/** Joue `inventaire` vers `rangement` ; relève les lectures de la plateforme, les écritures et ce qui est dit. */
async function inventorier(acces: Record<string, unknown>) {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "factice");
  const { principal } = (await import("../../scripts/livraison.mjs")) as unknown as { principal: Principal };
  const releve = { dit: [] as string[], erreurs: [] as string[], plateforme: [] as string[], ecrits: [] as string[] };
  const repondre = (lecture: string, stdout: string) => {
    releve.plateforme.push(lecture);
    return Promise.resolve({ code: 0, stdout, stderr: "" });
  };
  const code = await principal(
    ["inventaire", "/depot", "martin@boulangerie-martin.example", "--sortie", "rangement"],
    {
      lire: () => INSTANCE,
      executer: (commande: string) =>
        commande === "git" ? Promise.resolve({ code: 128, stdout: "", stderr: HORS_DEPOT }) : repondre(commande, "[]"),
      interroger: (chemin: string) =>
        repondre("api", chemin.endsWith("/schedules") ? '{"success":true,"result":{"schedules":[]}}' : "[]"),
      disque: disque(),
      ecrire: (chemin: string) => releve.ecrits.push(chemin),
      maintenant: () => new Date("2026-12-30T10:00:00Z"),
      ...acces,
    },
    { log: (m) => releve.dit.push(m), error: (m) => releve.erreurs.push(m) },
  );
  return { code, ...releve };
}

const refus = (message: string) => ({ code: 1, dit: [], erreurs: [`${message} ; l'inventaire n'a pas été écrit.`], plateforme: [], ecrits: [] });
const ecrit = { code: 0, dit: [`Inventaire écrit : rangement/${FICHIER}`], erreurs: [], ecrits: [`rangement/${FICHIER}`] };

describe("inventaire — git ne voit pas de dépôt, le disque en porte la marque", () => {
  it.each([
    ["dans l'emplacement", "/reel/rangement/.git"],
    ["dans un dossier parent", "/reel/.git"],
    ["d'un dépôt nu", "/reel/rangement/HEAD"],
  ])("la marque est %s : refusé avant toute lecture, avec la raison de git", async (_cas, marque) => {
    expect(await inventorier({ disque: disque(marque) })).toEqual(
      refus(
        "L'emplacement « rangement », ou un dossier qui le contient, porte la marque d'un dépôt versionné (« .git » ou « HEAD ») que git n'a pas pu lire (fatal: not a git repository: /disparu/.git/worktrees/site) : l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt",
      ),
    );
  });

  it.each([
    ["le chemin réel", { ...disque(), cheminReel: lever(erreurDuDisque("EACCES")) }],
    ["les marques", { ...disque(), existe: lever(erreurDuDisque("EACCES")) }],
  ])("le disque refuse de lire %s : le doute est un refus", async (_cas, illisible) => {
    expect(await inventorier({ disque: illisible })).toEqual(
      refus("Impossible de vérifier que l'emplacement « rangement » est hors de tout dépôt versionné (le disque n'a pas pu être lu)"),
    );
  });

  it("aucune marque : l'inventaire est écrit", async () => {
    expect(await inventorier({})).toMatchObject(ecrit);
  });
});
