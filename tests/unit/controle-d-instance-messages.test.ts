/**
 * Issue #496 — le geste `controler` sur un vrai dépôt dont `instance.json` ne se lit pas, et le chemin
 * tapé par la personne qui livre, rendu sans danger dans les messages de `controler` et d'`inventaire`.
 * Ni git ni le disque ne sont touchés ici : tout est doublé.
 */
import { describe, it, expect } from "vitest";
import type { SortieDeCommande } from "../../src/platform/instance/plateforme-de-livraison.ts";

type Lanceur = (commande: string, args: string[]) => Promise<SortieDeCommande>;
type LanceurEnFlux = (commande: string, args: string[]) => Promise<SortieDeCommande & { morceaux: Uint8Array[] }>;
type Acces = Record<string, unknown>;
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

const erreurDuDisque = (code: string, message = `${code}: lecture impossible`) => Object.assign(new Error(message), { code });
const reussie = (stdout: string): SortieDeCommande => ({ code: 0, stdout, stderr: "" });
const refusee = (stderr: string): SortieDeCommande => ({ code: 128, stdout: "", stderr });

/** Joue un geste ; toute lecture de fichier lève `erreur`, et git répond `question` à la question posée sur le dossier. */
async function jouer(argv: string[], erreur: Error, question: SortieDeCommande, disque: Partial<Disque> = {}) {
  const { lecturesDuDepot, principal } = (await import("../../scripts/livraison.mjs")) as unknown as Outils;
  const ecritures: unknown[] = [];
  const executer: Lanceur = async (commande, args) => {
    if (commande === "git" && args.includes("--is-inside-work-tree")) return question;
    throw new Error(`commande inattendue : ${commande} ${args.join(" ")}`);
  };
  const dit: string[] = [];
  const erreurs: string[] = [];
  const code = await principal(
    argv,
    {
      lire: () => {
        throw erreur;
      },
      ecrire: (chemin: string) => ecritures.push(chemin),
      executer,
      ...lecturesDuDepot(executer, async () => ({ ...reussie(""), morceaux: [] }), {
        cheminReel: (chemin) => chemin,
        existe: () => false,
        ...disque,
      }),
    },
    { log: (m) => dit.push(m), error: (m) => erreurs.push(m) },
  );
  return { code, dit, erreurs, ecritures };
}

const refus = (message: string) => ({ code: 1, dit: [], erreurs: [message], ecritures: [] });
const DANS_UN_DEPOT = reussie("true\n");
const HORS_DEPOT = refusee("fatal: not a git repository");

describe("le geste controler — un vrai dépôt dont instance.json ne se lit pas", () => {
  it.each([
    ["absent", erreurDuDisque("ENOENT"), "fichier introuvable"],
    ["interdit en lecture", erreurDuDisque("EACCES"), "droit de lecture refusé"],
    ["interdit par le système", erreurDuDisque("EPERM"), "droit de lecture refusé"],
    ["un dossier de ce nom", erreurDuDisque("EISDIR"), "c'est un dossier"],
    ["une autre erreur du disque", erreurDuDisque("EIO", "EIO: i/o error, read\nsuite"), "EIO: i/o error, read"],
  ])("%s : le fichier attendu et la raison sont dits", async (_cas, erreur, raison) => {
    const issue = await jouer(["controler", "clients/depot"], erreur, DANS_UN_DEPOT);
    expect(issue).toEqual(
      refus(`Le fichier « instance.json » attendu dans « clients/depot » n'a pas pu être lu (${raison}). Rien n'a été écrit.`),
    );
  });

  it("une erreur qui ne vient pas du disque n'est pas maquillée en fichier illisible", async () => {
    const defaut = new TypeError("défaut de l'outil");
    await expect(jouer(["controler", "clients/depot"], defaut, DANS_UN_DEPOT)).rejects.toBe(defaut);
  });
});

const TAPE = "a\n\u001b[31mb";
const NEUTRE = "a??[31mb";

describe("le chemin tapé est rendu sans danger dans les messages", () => {
  it.each([
    ["chemin absent", HORS_DEPOT, { cheminReel: () => { throw erreurDuDisque("ENOENT"); } }, `Le dossier « ${NEUTRE} » n'existe pas.`],
    ["hors de tout dépôt", HORS_DEPOT, {}, `Le chemin « ${NEUTRE} » n'est pas un dépôt versionné.`],
    ["dépôt refusé par git", refusee(""), { existe: () => true }, `Le chemin « ${NEUTRE} » n'a pas pu être lu comme un dépôt versionné.`],
    ["sans copie de travail", reussie("false\n"), {}, `Le dossier « ${NEUTRE} » n'est pas la copie de travail d'un dépôt versionné ; désigner un clone du dépôt.`],
    ["sans instance.json", DANS_UN_DEPOT, {}, `Le fichier « instance.json » attendu dans « ${NEUTRE} » n'a pas pu être lu (fichier introuvable).`],
  ])("controler, %s", async (_cas, question, disque, message) => {
    const issue = await jouer(["controler", TAPE], erreurDuDisque("ENOENT"), question, disque);
    expect(issue).toEqual(refus(`${message} Rien n'a été écrit.`));
  });

  it("un chemin de 300 caractères reste entier ; au-delà aussi", async () => {
    const juste = "d".repeat(300);
    const message = (chemin: string) => refus(`Le chemin « ${chemin} » n'est pas un dépôt versionné. Rien n'a été écrit.`);
    expect(await jouer(["controler", juste], erreurDuDisque("ENOENT"), HORS_DEPOT)).toEqual(message(juste));
    expect(await jouer(["controler", `${juste}d`], erreurDuDisque("ENOENT"), HORS_DEPOT)).toEqual(message(`${juste}d`));
  });

  it.each([
    ["dans un dépôt", DANS_UN_DEPOT, `L'emplacement « ${NEUTRE} » est dans un dépôt versionné`],
    ["absent", refusee("fatal: cannot change to 'x': No such file or directory"), `L'emplacement « ${NEUTRE} » n'existe pas`],
    ["non vérifiable", refusee(`fatal: refus de ${TAPE.replace("\n", "")}`), `l'emplacement « ${NEUTRE} » est hors de tout dépôt versionné (git : fatal: refus de a?[31mb)`],
  ])("inventaire, emplacement %s", async (_cas, question, extrait) => {
    const issue = await jouer(["inventaire", "/depot", "martin@boulangerie-martin.example", "--sortie", TAPE], erreurDuDisque("ENOENT"), question);
    expect(issue).toMatchObject({ code: 1, dit: [], ecritures: [] });
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain(extrait);
  });

  it("inventaire, dépôt sans instance.json : le message reprend le chemin tapé, sans danger", async () => {
    const erreur = erreurDuDisque("ENOENT", `ENOENT: open '\u001b[31mb/instance.json'`);
    const issue = await jouer(["inventaire", "\u001b[31mb", "martin@boulangerie-martin.example", "--sortie", "/rangement"], erreur, HORS_DEPOT);
    expect(issue).toEqual(
      refus("Le fichier « instance.json » attendu dans « ?[31mb » n'a pas pu être lu (fichier introuvable). L'inventaire n'a pas été écrit."),
    );
  });
});
