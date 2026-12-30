/**
 * Issue #493 — le geste `controler` lancé sur un dossier que git ne lit pas comme un dépôt : le message
 * dit la cause, puis une seule fois que rien n'a été écrit. Git rend le même code (128) pour un dossier
 * hors de tout dépôt et pour un dépôt qu'il ne sait pas lire : « pas un dépôt versionné » n'est dit que
 * si le disque n'en porte aucune marque. Ni git ni le disque ne sont touchés ici : tout est doublé.
 */
import { describe, it, expect } from "vitest";
import type { SortieDeCommande } from "../../src/platform/instance/plateforme-de-livraison.ts";

type Lanceur = (commande: string, args: string[]) => Promise<SortieDeCommande>;
type LanceurEnFlux = (commande: string, args: string[]) => Promise<SortieDeCommande & { morceaux: Uint8Array[] }>;
type Acces = Record<string, (...args: string[]) => unknown>;
interface Disque {
  cheminReel: (chemin: string) => string;
  existe: (chemin: string) => boolean;
}

interface Outils {
  lecturesDuDepot: (executer: Lanceur, executerEnFlux: LanceurEnFlux, disque: Disque) => Acces;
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

const DEPOT = "clients/depot";
const REEL = "/travail/clients/depot";

const erreurDuDisque = (code: string) => Object.assign(new Error(`${code}: lecture impossible`), { code });
const reussie = (stdout: string): SortieDeCommande => ({ code: 0, stdout, stderr: "" });
/** Le texte de git est traduit exprès : il ne doit jamais servir à décider. */
const refusee = (stderr: string): SortieDeCommande => ({ code: 128, stdout: "", stderr });
const HORS_DEPOT = refusee("fatal : ni ceci ni aucun de ses répertoires parents n'est un dépôt git\nseconde ligne");

interface Situation {
  /** Ce que rend la lecture d'`instance.json` ; une erreur est levée. */
  instance?: string | Error;
  fichiersSuivis?: SortieDeCommande;
  question?: SortieDeCommande;
  /** Chemins réels présents sur le disque ; une erreur est levée à toute recherche. */
  presents?: string[] | Error;
  cheminReel?: string | Error;
}

async function jouer(situation: Situation) {
  const { lecturesDuDepot, principal } = (await import("../../scripts/livraison.mjs")) as unknown as Outils;
  const { instance = INSTANCE, fichiersSuivis = HORS_DEPOT, question = HORS_DEPOT, presents = [], cheminReel = REEL } = situation;
  const ecritures: string[] = [];
  const executer: Lanceur = async (commande, args) => {
    if (commande === "git" && args.includes("ls-files")) return fichiersSuivis;
    if (commande === "git" && args.includes("--is-inside-work-tree")) return question;
    throw new Error(`commande inattendue : ${commande} ${args.join(" ")}`);
  };
  const disque: Disque = {
    cheminReel: () => {
      if (cheminReel instanceof Error) throw cheminReel;
      return cheminReel;
    },
    existe: (chemin) => {
      if (presents instanceof Error) throw presents;
      return presents.includes(chemin);
    },
  };
  const acces: Acces = {
    lire: () => {
      if (instance instanceof Error) throw instance;
      return instance;
    },
    ecrire: (chemin) => ecritures.push(chemin),
    ...lecturesDuDepot(executer, async () => ({ ...reussie(""), morceaux: [] }), disque),
  };
  const dit: string[] = [];
  const erreurs: string[] = [];
  const code = await principal(["controler", DEPOT], acces, { log: (m) => dit.push(m), error: (m) => erreurs.push(m) });
  return { code, dit, erreurs, ecritures };
}

const refus = (message: string) => ({ code: 1, dit: [], erreurs: [message], ecritures: [] });

const PAS_UN_DEPOT = "Le chemin « clients/depot » n'est pas un dépôt versionné. Rien n'a été écrit.";
const ABSENT = "Le dossier « clients/depot » n'existe pas. Rien n'a été écrit.";
const SANS_COPIE =
  "Le dossier « clients/depot » n'est pas la copie de travail d'un dépôt versionné ; désigner un clone du dépôt. Rien n'a été écrit.";
const illisible = (detail: string) => `Le chemin « clients/depot » n'a pas pu être lu comme un dépôt versionné${detail}. Rien n'a été écrit.`;

describe("le geste controler — le dossier désigné n'est pas un dépôt lisible", () => {
  it.each([
    ["sans fichier d'instance", { instance: erreurDuDisque("ENOENT") }],
    ["avec un fichier d'instance", {}],
    ["un fichier au lieu d'un dossier", { instance: erreurDuDisque("ENOTDIR") }],
  ])("hors de tout dépôt, %s : ce n'est pas un dépôt versionné", async (_cas, situation) => {
    expect(await jouer(situation)).toEqual(refus(PAS_UN_DEPOT));
  });

  it.each(["ENOENT", "ENOTDIR"])("un chemin absent (%s) : le dossier n'existe pas", async (code) => {
    const issue = await jouer({ instance: erreurDuDisque(code), cheminReel: erreurDuDisque(code) });
    expect(issue).toEqual(refus(ABSENT));
  });

  it("un dépôt nu : il n'a pas de copie de travail", async () => {
    const issue = await jouer({ instance: erreurDuDisque("ENOENT"), question: reussie("false\n") });
    expect(issue).toEqual(refus(SANS_COPIE));
  });

  it.each([
    ["dans le dossier", `${REEL}/.git`],
    ["dans un dossier parent", "/travail/.git"],
    ["à la racine du disque", "/.git"],
    ["d'un dépôt nu", `${REEL}/HEAD`],
  ])("git refuse un dépôt dont la marque est là (%s) : sa raison, jamais « pas un dépôt »", async (_cas, marque) => {
    const question = refusee("fatal: detected dubious ownership in repository\nconseil");
    const issue = await jouer({ instance: erreurDuDisque("ENOENT"), question, presents: [marque] });
    expect(issue).toEqual(refus(illisible(" (fatal: detected dubious ownership in repository)")));
  });

  it.each([
    ["le chemin réel", { cheminReel: erreurDuDisque("EACCES") }],
    ["les marques d'un dépôt", { presents: erreurDuDisque("EACCES") }],
  ])("le disque refuse de lire %s : la raison de git, jamais « pas un dépôt »", async (_cas, situation) => {
    const issue = await jouer({ ...situation, question: refusee("fatal: Permission denied") });
    expect(issue).toEqual(refus(illisible(" (fatal: Permission denied)")));
  });

  it.each([
    ["avec la raison de git", "fatal: index file smaller than expected\n", " (fatal: index file smaller than expected)"],
    ["sans raison donnée", "", ""],
  ])("un vrai dépôt dont les fichiers suivis ne se lisent pas, %s", async (_cas, stderr, detail) => {
    const issue = await jouer({ fichiersSuivis: refusee(stderr), question: reussie("true\n") });
    expect(issue).toEqual(refus(illisible(detail)));
  });

  it("git introuvable et pas de fichier d'instance : la commande est nommée", async () => {
    const absente: SortieDeCommande = { code: 1, stdout: "", stderr: "spawn git ENOENT", introuvable: true };
    const issue = await jouer({ instance: erreurDuDisque("ENOENT"), question: absente });
    expect(issue).toEqual(
      refus("La commande « git » est introuvable sur ce poste ; l'installer, puis relancer. Rien n'a été écrit."),
    );
  });
});
