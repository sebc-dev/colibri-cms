/**
 * Issue #503 — deux emplacements que `inventaire` jugeait mal : celui qui porte la marque d'un dépôt que git
 * ne sait plus lire (accepté à tort), et celui où rien ne peut être écrit (erreur brute, après les lectures de
 * la plateforme). Tout est doublé ; le vrai disque est joué par `scripts/batir-site-jetable.mjs`.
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
async function inventorier(acces: Record<string, unknown>, git = HORS_DEPOT) {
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
        commande === "git" ? Promise.resolve({ code: 128, stdout: "", stderr: git }) : repondre(commande, "[]"),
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
    ["dans l'emplacement", ["/reel/rangement/.git"]],
    ["dans un dossier parent", ["/reel/.git"]],
    ["d'un dépôt nu", ["/reel/rangement/HEAD", "/reel/rangement/objects", "/reel/rangement/refs"]],
    ["d'un dépôt nu qui a perdu ses références", ["/reel/rangement/HEAD", "/reel/rangement/objects"]],
    ["d'un dépôt nu qui a perdu ses objets", ["/reel/HEAD", "/reel/refs"]],
  ])("la marque est %s : refusé avant toute lecture, avec la raison de git", async (_cas, marques) => {
    expect(await inventorier({ disque: disque(...marques) })).toEqual(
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

  it.each([
    ["dans l'emplacement", ["/reel/rangement/HEAD"]],
    ["dans un dossier parent", ["/reel/HEAD"]],
    ["à la racine du disque", ["/HEAD"]],
    ["à côté d'objets d'un autre dossier", ["/reel/rangement/HEAD", "/reel/objects"]],
  ])("un fichier nommé HEAD %s, sans rien d'un dépôt à côté de lui : l'inventaire est écrit", async (_cas, presents) => {
    expect(await inventorier({ disque: disque(...presents) })).toMatchObject(ecrit);
  });

  it("aucune marque : l'inventaire est écrit", async () => {
    expect(await inventorier({})).toMatchObject(ecrit);
    expect(await inventorier({}, "warning: réglage inconnu\nfatal: not a git repository")).toMatchObject(ecrit);
  });

  // Le texte que d'autres versions de git rendent sur un arbre de travail ou un sous-module orphelin.
  const AUTRE_VERSION = "fatal: gitfile does not point to a valid repository: /reel/rangement/.git";

  it("une autre version de git le dit autrement : le même refus", async () => {
    expect(await inventorier({ disque: disque("/reel/rangement/.git") }, AUTRE_VERSION)).toEqual(
      refus(
        `L'emplacement « rangement », ou un dossier qui le contient, porte la marque d'un dépôt versionné (« .git » ou « HEAD ») que git n'a pas pu lire (${AUTRE_VERSION}) : l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt`,
      ),
    );
  });

  it("aucune marque, mais git échoue pour une autre raison : le doute est un refus", async () => {
    expect(await inventorier({}, AUTRE_VERSION)).toEqual(
      refus(`Impossible de vérifier que l'emplacement « rangement » est hors de tout dépôt versionné (git : ${AUTRE_VERSION})`),
    );
  });
});

const RAISONS: [string, string][] = [
  ["EACCES", "droit d'écriture refusé"],
  ["EPERM", "droit d'écriture refusé"],
  ["EROFS", "le disque est en lecture seule"],
  ["ENOSPC", "le disque est plein"],
  ["EISDIR", "un dossier porte déjà ce nom"],
  ["ENOENT", "le dossier n'existe plus"],
  ["EIO", "EIO: accès impossible"],
];
const nonRecu = (raison: string) => refus(`L'emplacement « rangement » ne peut pas recevoir le fichier « ${FICHIER} » (${raison})`);

describe("inventaire — un emplacement où rien ne peut être écrit", () => {
  it.each(RAISONS)("constaté d'avance (%s) : dit avant toute lecture de la plateforme", async (code, raison) => {
    const questions: string[][] = [];
    const exigerLEcriture = (...question: string[]) => {
      questions.push(question);
      throw erreurDuDisque(code);
    };
    expect(await inventorier({ exigerLEcriture })).toEqual(nonRecu(raison));
    expect(questions).toEqual([["rangement", FICHIER]]);
  });

  it.each(RAISONS)("refusé seulement au moment d'écrire (%s) : la même phrase, code 1", async (code, raison) => {
    const issue = await inventorier({ ecrire: () => Promise.reject(erreurDuDisque(code)) });
    expect(issue).toEqual({ ...nonRecu(raison), plateforme: ["wrangler", "wrangler", "api", "api", "gh"] });
  });

  it.each(["exigerLEcriture", "ecrire"])("un défaut de l'outil dans « %s » n'est pas maquillé en refus du disque", async (moyen) => {
    const defaut = Object.assign(new TypeError("défaut de l'outil"), { code: "ERR_INVALID_ARG_TYPE" });
    await expect(inventorier({ [moyen]: lever(defaut) })).rejects.toBe(defaut);
  });
});

describe("inventaire — le nom du fichier pris entre le contrôle et l'écriture", () => {
  it("SC-01c — la mise en place trouve le nom pris : refus qui nomme l'emplacement et le fichier et dit quoi faire", async () => {
    const issue = await inventorier({ ecrire: () => Promise.reject(erreurDuDisque("EEXIST")) });
    expect(issue).toMatchObject({ code: 1, dit: [] });
    expect(issue.erreurs).toHaveLength(1);
    const [message] = issue.erreurs;
    expect(message).toContain("« rangement »");
    expect(message).toContain(`« ${FICHIER} »`);
    expect(message).toMatch(/pas remplacé/);
    expect(message).toMatch(/renommer/i);
    expect(message).toMatch(/retirer/i);
    expect(message).toMatch(/relancer/i);
    expect(message).toMatch(/l'inventaire n'a pas été écrit\.$/i);
  });

  it("SC-01c — le même code à l'ouverture du fichier provisoire n'est pas pris pour un inventaire déjà là", async () => {
    const collision = Object.assign(erreurDuDisque("EEXIST"), { syscall: "open" });
    const issue = await inventorier({ ecrire: () => Promise.reject(collision) });
    expect(issue).toMatchObject({ code: 1, dit: [] });
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("ne peut pas recevoir le fichier");
    expect(issue.erreurs[0]).not.toMatch(/pas remplacé/);
  });

  it.each(["EPERM", "ENOTSUP", "EOPNOTSUPP"])(
    "un disque qui refuse la mise en place (%s) : le refus le dit, sans accuser les droits du dossier",
    async (code) => {
      const refuse = Object.assign(erreurDuDisque(code), { syscall: "link" });
      const issue = await inventorier({ ecrire: () => Promise.reject(refuse) });
      expect(issue).toMatchObject({ code: 1, dit: [] });
      expect(issue.erreurs).toEqual([
        `L'emplacement « rangement » ne peut pas recevoir le fichier « ${FICHIER} » (ce disque ne permet pas de poser le fichier sans risquer d'en remplacer un autre ; désigner un dossier sur un autre disque) ; l'inventaire n'a pas été écrit.`,
      ]);
    },
  );

  it("un droit refusé hors de la mise en place reste dit comme un droit refusé", async () => {
    const issue = await inventorier({ ecrire: () => Promise.reject(Object.assign(erreurDuDisque("EPERM"), { syscall: "open" })) });
    expect(issue.erreurs).toEqual([
      `L'emplacement « rangement » ne peut pas recevoir le fichier « ${FICHIER} » (droit d'écriture refusé) ; l'inventaire n'a pas été écrit.`,
    ]);
  });
});
