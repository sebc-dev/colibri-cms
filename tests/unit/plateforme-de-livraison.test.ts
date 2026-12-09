/**
 * Ticket 07 (020-deploiement-instance-client) — le geste `base` de l'outil de
 * livraison crée la base `colibri` dans le compte du fichier d'instance, par une
 * enveloppe d'accès à la plateforme. L'exécuteur de commandes est doublé par des
 * sorties enregistrées de wrangler : la frontière est mockée, pas la logique.
 */
import { describe, it, expect } from "vitest";
import { creerLaBase, semerLaPremiereAdresse } from "../../src/platform/instance/plateforme-de-livraison.ts";

const COMPTE = "fedcba9876543210fedcba9876543210";
const COMPTE_PAR_DEFAUT = "11111111111111111111111111111111";

interface CommandeLancee {
  commande: string;
  args: string[];
  compte: string | undefined;
}

interface Sortie {
  code: number;
  stdout: string;
  stderr: string;
  introuvable?: boolean;
}

function instance(retirer: string[] = []): string {
  const contenu: Record<string, string> = {
    domain: "boulangerie-martin.fr",
    senderAddress: "code@envoi.boulangerie-martin.fr",
    depotDePublication: "boulangerie-martin/site",
    compteCloudflare: COMPTE,
  };
  return JSON.stringify(
    Object.fromEntries(Object.entries(contenu).filter(([nom]) => !retirer.includes(nom))),
  );
}

function lireInstance(texte: string): (chemin: string, encodage: "utf8") => Promise<string> {
  return (chemin) => {
    if (!chemin.endsWith("instance.json")) return Promise.reject(new Error(`lecture inattendue : ${chemin}`));
    return Promise.resolve(texte);
  };
}

function executeurEnregistre(reponses: { liste: Sortie; creation?: Sortie }) {
  const lancees: CommandeLancee[] = [];
  const executer = (
    commande: string,
    args: string[],
    env: Record<string, string | undefined>,
  ): Promise<Sortie> => {
    lancees.push({ commande, args, compte: env.CLOUDFLARE_ACCOUNT_ID });
    if (args.includes("list")) return Promise.resolve(reponses.liste);
    if (args.includes("create")) {
      return Promise.resolve(reponses.creation ?? { code: 0, stdout: "", stderr: "" });
    }
    return Promise.reject(new Error(`commande inattendue : ${args.join(" ")}`));
  };
  return { executer, lancees };
}

const listeVide: Sortie = { code: 0, stdout: "[]", stderr: "" };
const listeAvecColibri: Sortie = {
  code: 0,
  stdout: JSON.stringify([
    { uuid: "aaaaaaaa-0000-0000-0000-000000000001", name: "autre-base" },
    { uuid: "aaaaaaaa-0000-0000-0000-000000000002", name: "colibri" },
  ]),
  stderr: "",
};
const accesRefuse: Sortie = {
  code: 1,
  stdout: "",
  stderr: "✘ [ERROR] A request to the Cloudflare API failed. Authentication error [code: 10000]",
};

const estEcriture = (c: CommandeLancee): boolean => !c.args.includes("list");

describe("livraison — geste base", () => {
  it("SC-07a — sur un compte sans base, la base colibri est créée dans ce compte", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: listeVide });

    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(resultat.code).toBe(0);
    const creations = lancees.filter((c) => c.args.includes("create"));
    expect(creations).toHaveLength(1);
    expect(creations[0]?.args).toContain("colibri");
    expect(creations[0]?.compte).toBe(COMPTE);
  });

  it("SC-07a — une liste qui ne porte que d'autres bases ne suffit pas : colibri est créée", async () => {
    const autres: Sortie = {
      code: 0,
      stdout: JSON.stringify([{ uuid: "aaaaaaaa-0000-0000-0000-000000000001", name: "colibri-recette" }]),
      stderr: "",
    };
    const { executer, lancees } = executeurEnregistre({ liste: autres });

    await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(lancees.filter((c) => c.args.includes("create"))).toHaveLength(1);
  });

  it("SC-07b — sur un compte qui porte déjà colibri, aucune base n'est créée et l'outil le dit", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: listeAvecColibri });

    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(resultat.code).toBe(0);
    expect(lancees.filter(estEcriture)).toEqual([]);
    expect(resultat.message).toMatch(/existe déjà/);
  });

  it("SC-07c — toute commande part avec le compte du fichier d'instance, malgré le compte par défaut de la connexion", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: listeVide });
    const memoire = globalThis.process.env.CLOUDFLARE_ACCOUNT_ID;
    globalThis.process.env.CLOUDFLARE_ACCOUNT_ID = COMPTE_PAR_DEFAUT;
    try {
      await creerLaBase("/depot", lireInstance(instance()), executer);
    } finally {
      if (memoire === undefined) delete globalThis.process.env.CLOUDFLARE_ACCOUNT_ID;
      else globalThis.process.env.CLOUDFLARE_ACCOUNT_ID = memoire;
    }

    expect(lancees.length).toBeGreaterThan(0);
    expect(lancees.map((c) => c.compte)).toEqual(lancees.map(() => COMPTE));
  });

  it("SC-07d — sans accès au compte, le geste échoue en le disant et aucune écriture ne part", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: accesRefuse });

    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(resultat.code).not.toBe(0);
    expect(resultat.message).toContain(COMPTE);
    expect(resultat.message).toMatch(/accès/);
    expect(lancees.filter(estEcriture)).toEqual([]);
  });

  it("SC-07e — sans compteCloudflare, le geste échoue en nommant le champ et aucune commande ne part", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: listeVide });

    const resultat = await creerLaBase("/depot", lireInstance(instance(["compteCloudflare"])), executer);

    expect(resultat.code).not.toBe(0);
    expect(resultat.message).toContain("compteCloudflare");
    expect(lancees).toEqual([]);
  });

  it("une liste des bases qui n'est pas un tableau est dite illisible et aucune base n'est créée", async () => {
    const enveloppee: Sortie = { code: 0, stdout: JSON.stringify({ result: [] }), stderr: "" };
    const { executer, lancees } = executeurEnregistre({ liste: enveloppee });

    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(resultat.code).not.toBe(0);
    expect(resultat.message).toMatch(/illisible/);
    expect(lancees.filter(estEcriture)).toEqual([]);
  });

  it("une liste des bases qui n'est pas du JSON est dite illisible et aucune base n'est créée", async () => {
    const brouillee: Sortie = { code: 0, stdout: "pas du json", stderr: "" };
    const { executer, lancees } = executeurEnregistre({ liste: brouillee });

    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);

    expect(resultat.code).not.toBe(0);
    expect(resultat.message).toMatch(/illisible/);
    expect(lancees.filter(estEcriture)).toEqual([]);
  });
});

/** Exécuteur du geste `semer` : la lecture rend `lecture`, l'insertion réussit. */
function executeurDuSemis(lecture: Sortie) {
  const lancees: CommandeLancee[] = [];
  const executer = (
    commande: string,
    args: string[],
    env: Record<string, string | undefined>,
  ): Promise<Sortie> => {
    lancees.push({ commande, args, compte: env.CLOUDFLARE_ACCOUNT_ID });
    const requete = args.at(-1) ?? "";
    if (requete.startsWith("select")) return Promise.resolve(lecture);
    if (requete.startsWith("insert")) return Promise.resolve({ code: 0, stdout: "[]", stderr: "" });
    return Promise.reject(new Error(`commande inattendue : ${args.join(" ")}`));
  };
  return { executer, lancees };
}

const tableLue = (...adresses: string[]): Sortie => ({
  code: 0,
  stdout: JSON.stringify([{ results: adresses.map((adresse) => ({ adresse })), success: true }]),
  stderr: "",
});

const estInsertion = (c: CommandeLancee): boolean => c.args.some((arg) => arg.includes("insert"));

describe("livraison — geste semer", () => {
  it("SC-08a — table vide : un seul insert part, avec l'adresse rognée, sur le compte du fichier d'instance", async () => {
    const { executer, lancees } = executeurDuSemis(tableLue());

    const resultat = await semerLaPremiereAdresse("/depot", "  Claire@example.com  ", lireInstance(instance()), executer);

    expect(resultat.code).toBe(0);
    expect(lancees).toHaveLength(2);
    expect(lancees[1]?.args).toEqual([
      "d1",
      "execute",
      "colibri",
      "--remote",
      "--json",
      "--command",
      "insert into adresses_autorisees (adresse) values ('Claire@example.com')",
    ]);
    expect(lancees.map((c) => c.compte)).toEqual([COMPTE, COMPTE]);
  });

  it("SC-08b — une autre adresse en place : aucun insert, le geste échoue en le disant", async () => {
    const { executer, lancees } = executeurDuSemis(tableLue("autre@example.com"));

    const resultat = await semerLaPremiereAdresse("/depot", "claire@example.com", lireInstance(instance()), executer);

    expect(resultat.code).toBe(1);
    expect(resultat.message).toMatch(/autre adresse est déjà autorisée/);
    expect(lancees).toHaveLength(1);
    expect(lancees.filter(estInsertion)).toEqual([]);
  });

  it("SC-08c — la même adresse sous une autre casse : aucun insert, le geste réussit en le disant", async () => {
    const { executer, lancees } = executeurDuSemis(tableLue("claire@example.com"));

    const resultat = await semerLaPremiereAdresse("/depot", "CLAIRE@example.com", lireInstance(instance()), executer);

    expect(resultat.code).toBe(0);
    expect(resultat.message).toMatch(/déjà/);
    expect(lancees).toHaveLength(1);
    expect(lancees.filter(estInsertion)).toEqual([]);
  });

  it.each([
    ["vide", ""],
    ["sans arobase", "sans-arobase"],
  ])("SC-08d — adresse %s : aucune commande ne part vers la plateforme", async (_cas, saisie) => {
    const { executer, lancees } = executeurDuSemis(tableLue());

    const resultat = await semerLaPremiereAdresse("/depot", saisie, lireInstance(instance()), executer);

    expect(resultat.code).toBe(1);
    expect(resultat.message).toMatch(/pas bien formée/);
    expect(lancees).toEqual([]);
  });

  it.each([
    ["un objet nu", "{}"],
    ["un tableau vide", "[]"],
    ["un bloc en échec", '[{"success":false,"results":[]}]'],
    ["un bloc sans résultats", "[{}]"],
    ["une ligne sans adresse", '[{"results":[{}]}]'],
    ["autre chose que du JSON", "pas du json"],
  ])("une lecture qui rend %s est dite illisible et rien n'est inscrit", async (_cas, stdout) => {
    const { executer, lancees } = executeurDuSemis({ code: 0, stdout, stderr: "" });

    const resultat = await semerLaPremiereAdresse("/depot", "claire@example.com", lireInstance(instance()), executer);

    expect(resultat.code).toBe(1);
    expect(resultat.message).toMatch(/illisible/);
    expect(lancees).toHaveLength(1);
    expect(lancees.filter(estInsertion)).toEqual([]);
  });
});

const wranglerIntrouvable: Sortie = { code: 1, stdout: "", stderr: "spawn wrangler ENOENT", introuvable: true };

describe("livraison — la commande de la plateforme, trouvée dans le clone du produit", () => {
  async function outils() {
    return (await import("../../scripts/livraison.mjs")) as unknown as {
      cheminDeLaCommande: (commande: string, racineDuProduit: string) => string;
      racineDuProduit: (urlDuModule: string) => string;
      sortieDUnEchecDeLancement: (
        e: { code?: string; message?: string },
        stdout: string,
      ) => { code: number; stdout: string; stderr: string; introuvable: boolean };
    };
  }

  it("SC-01b — un échec de lancement ENOENT est marqué introuvable, une autre erreur ne l'est pas", async () => {
    const { sortieDUnEchecDeLancement } = await outils();
    expect(sortieDUnEchecDeLancement({ code: "ENOENT", message: "spawn wrangler ENOENT" }, "")).toEqual({
      code: 1,
      stdout: "",
      stderr: "spawn wrangler ENOENT",
      introuvable: true,
    });
    const refusee = sortieDUnEchecDeLancement({ code: "EACCES", message: "spawn wrangler EACCES" }, "début");
    expect(refusee.code).toBe(1);
    expect(refusee.stdout).toBe("début");
    expect(refusee.introuvable).toBe(false);
  });

  it("SC-01a — wrangler se lance par le binaire installé avec le produit, sous la racine du clone", async () => {
    const { cheminDeLaCommande } = await outils();
    expect(cheminDeLaCommande("wrangler", "/home/integrateur/produit")).toBe(
      "/home/integrateur/produit/node_modules/.bin/wrangler",
    );
  });

  it.each(["git", "gh", "sh", "curl"])(
    "SC-01a — %s reste cherchée dans le chemin de recherche du poste : le nom est gardé tel quel",
    async (commande) => {
      const { cheminDeLaCommande } = await outils();
      expect(cheminDeLaCommande(commande, "/home/integrateur/produit")).toBe(commande);
    },
  );

  it("SC-01a — la racine du produit se déduit de l'emplacement de l'outil (scripts/livraison.mjs)", async () => {
    const { racineDuProduit } = await outils();
    expect(racineDuProduit("file:///home/integrateur/produit/scripts/livraison.mjs")).toBe("/home/integrateur/produit");
  });

  it("SC-01a — la logique de la plateforme continue de demander wrangler par son nom", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: listeVide });
    await creerLaBase("/depot", lireInstance(instance()), executer);
    expect(lancees.map((c) => c.commande)).toEqual(["wrangler", "wrangler"]);
  });
});

describe("livraison — une commande introuvable", () => {
  it("SC-01b — base : wrangler introuvable est nommé, avec l'invitation à jouer npm ci, sans accuser la connexion", async () => {
    const { executer } = executeurEnregistre({ liste: wranglerIntrouvable });
    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);
    expect(resultat.code).toBe(1);
    expect(resultat.message).toContain("« wrangler »");
    expect(resultat.message).toMatch(/introuvable/);
    expect(resultat.message).toMatch(/npm ci/);
    expect(resultat.message).not.toMatch(/accès au compte|connexion/);
  });

  it("SC-01b — semer : wrangler introuvable est nommé, sans accuser la connexion", async () => {
    const { executer } = executeurDuSemis(wranglerIntrouvable);
    const resultat = await semerLaPremiereAdresse("/depot", "claire@example.com", lireInstance(instance()), executer);
    expect(resultat.code).toBe(1);
    expect(resultat.message).toContain("« wrangler »");
    expect(resultat.message).toMatch(/introuvable/);
    expect(resultat.message).not.toMatch(/accès au compte|connexion/);
  });

  it("SC-01b — le signal introuvable prime sur le code de sortie, même si la sortie d'erreur parle d'authentification", async () => {
    const { executer } = executeurEnregistre({
      liste: { ...wranglerIntrouvable, stderr: "Authentication error [code: 10000]" },
    });
    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);
    expect(resultat.message).toMatch(/introuvable/);
    expect(resultat.message).not.toMatch(/accès au compte/);
  });

  it("SC-01b — une commande présente qui échoue garde le message d'accès au compte, sans la dire introuvable", async () => {
    const { executer } = executeurEnregistre({ liste: accesRefuse });
    const resultat = await creerLaBase("/depot", lireInstance(instance()), executer);
    expect(resultat.code).toBe(1);
    expect(resultat.message).toContain(`La connexion n'a pas accès au compte ${COMPTE}`);
    expect(resultat.message).not.toMatch(/introuvable/);
  });

  it("SC-01c — base : wrangler introuvable, une seule commande lancée et aucune écriture", async () => {
    const { executer, lancees } = executeurEnregistre({ liste: wranglerIntrouvable });
    await creerLaBase("/depot", lireInstance(instance()), executer);
    expect(lancees).toHaveLength(1);
    expect(lancees.filter(estEcriture)).toEqual([]);
  });

  it("SC-01c — semer : wrangler introuvable, aucune insertion lancée", async () => {
    const { executer, lancees } = executeurDuSemis(wranglerIntrouvable);
    await semerLaPremiereAdresse("/depot", "claire@example.com", lireInstance(instance()), executer);
    expect(lancees).toHaveLength(1);
    expect(lancees.filter(estInsertion)).toEqual([]);
  });
});
