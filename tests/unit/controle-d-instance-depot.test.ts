/**
 * Ticket 04 (020-deploiement-instance-client) — le contrôle d'instance refuse
 * tout identifiant désigné de l'intégrateur et toute valeur à forme de clé
 * dans les fichiers versionnés. Fonction pure : reçoit les fichiers versionnés
 * (chemin + texte) et les proscrits, rend la liste des refus { champ, motif }.
 * Valeurs fictives ; les valeurs à forme de clé sont composées à l'exécution.
 */
import { describe, it, expect } from "vitest";
import {
  controlerLesAnciennesVersions,
  controlerLesFichiersVersionnes,
  controlerLHistorique,
} from "../../src/platform/instance/controle.ts";
import { IDENTITE_DE_LIVRAISON } from "../../src/platform/instance/depot-du-client.ts";

const INTEGRATEUR = "agence-fictive";
const DOMAINE = "agence-fictive.example";

const cle = {
  githubFin: "github_pat_" + "A1b2C3d4E5".repeat(8),
  githubClassique: "ghp_" + "a1B2c3D4e5".repeat(3) + "a1B2c3",
  cloudflare: "cfut_" + "x9Y8z7W6v5".repeat(4),
};

const instance = JSON.stringify({
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: "boulangerie-martin/site",
  compteCloudflare: "fedcba9876543210fedcba9876543210",
});

function fichiers(...extra: { chemin: string; texte: string }[]) {
  return [{ chemin: "instance.json", texte: instance }, ...extra];
}

function messages(refus: { champ: string; motif: string }[]): string {
  return refus.map((r) => `${r.champ} ${r.motif}`).join("\n");
}

describe("contrôle d’instance — identifiants désignés de l’intégrateur", () => {
  it("SC-04a — un identifiant désigné dans le dépôt de publication du fichier d’instance est refusé, fichier et identifiant nommés", () => {
    const texte = JSON.stringify({ ...JSON.parse(instance), depotDePublication: `${INTEGRATEUR}/site` });
    const refus = controlerLesFichiersVersionnes([{ chemin: "instance.json", texte }], [INTEGRATEUR]);
    expect(refus.length).toBeGreaterThan(0);
    expect(messages(refus)).toContain("instance.json");
    expect(messages(refus)).toContain(INTEGRATEUR);
  });

  it("SC-04b — un nom de domaine désigné dans un fichier du contenu est refusé, fichier nommé", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "src/content/pages/accueil.md", texte: `Réalisé par ${DOMAINE}\n` }),
      [DOMAINE],
    );
    expect(messages(refus)).toContain("src/content/pages/accueil.md");
  });

  it("SC-04b — un fichier hors contenu est aussi refusé, et la recherche vaut dans un mot plus long", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "wrangler.jsonc", texte: `{ "name": "x-${INTEGRATEUR}-prod" }` }),
      [INTEGRATEUR],
    );
    expect(messages(refus)).toContain("wrangler.jsonc");
  });

  it("SC-04c — un identifiant présent avec une autre casse provoque le même échec", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "README.md", texte: `Contact : ${INTEGRATEUR.toUpperCase()}\n` }),
      [INTEGRATEUR],
    );
    expect(messages(refus)).toContain("README.md");
  });

  it("SC-04c — la casse du proscrit désigné est indifférente", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "README.md", texte: `Contact : ${INTEGRATEUR}\n` }),
      [INTEGRATEUR.toUpperCase()],
    );
    expect(messages(refus)).toContain("README.md");
  });

  it("SC-04d — identifiants désignés absents partout : aucun refus à ce titre", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "README.md", texte: "Un site vitrine.\n" }),
      [INTEGRATEUR, DOMAINE],
    );
    expect(refus).toEqual([]);
  });

  it("SC-04d — liste de proscrits vide : aucun refus", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "README.md", texte: `${INTEGRATEUR}\n` }),
      [],
    );
    expect(refus).toEqual([]);
  });
});

describe("contrôle d’instance — valeurs à forme de clé", () => {
  it.each(Object.entries(cle))(
    "SC-04e — une valeur de forme %s fait échouer le contrôle en nommant fichier et ligne, sans reproduire la valeur",
    (_forme, valeur) => {
      const refus = controlerLesFichiersVersionnes(
        fichiers({ chemin: "config/ci.yml", texte: `a: 1\nb: 2\njeton: ${valeur}\n` }),
        [],
      );
      const sortie = messages(refus);
      expect(refus.length).toBeGreaterThan(0);
      expect(sortie).toContain("config/ci.yml");
      expect(sortie).toMatch(/\b3\b/);
      expect(sortie).not.toContain(valeur);
      for (let i = 0; i + 6 <= valeur.length; i++) {
        expect(sortie).not.toContain(valeur.slice(i, i + 6));
      }
    },
  );

  it("SC-04f — aucun fichier versionné ne porte de valeur de cette forme : aucun refus à ce titre", () => {
    const refus = controlerLesFichiersVersionnes(
      fichiers({ chemin: "README.md", texte: "ghp_ est un préfixe ; github_pat_ aussi.\nrien d'autre\n" }),
      [],
    );
    expect(refus).toEqual([]);
  });
});

/**
 * Le geste en ligne de commande (`scripts/livraison.mjs`) : lecture des fichiers versionnés par
 * l'accès reçu, lecture de `--proscrire`. Accès en mémoire, aucune commande lancée.
 */
interface Sortie {
  log: (m: string) => void;
  error: (m: string) => void;
}
type Acces = Record<string, (...args: string[]) => unknown>;
interface Livraison {
  controler: (
    depot: string,
    acces: Acces,
    sortie?: Sortie,
    proscrits?: string[],
  ) => Promise<{ code: number; refus: { champ: string; motif: string }[] }>;
  principal: (argv: string[], acces: Acces, sortie: Sortie) => Promise<number>;
}

async function livraison(): Promise<Livraison> {
  const module: Livraison = await import("../../scripts/livraison.mjs");
  return module;
}

function erreurDeLecture(code: string): Error {
  return Object.assign(new Error("lecture impossible"), { code });
}

/** Dépôt en mémoire : `textes` par chemin relatif ; une valeur `Error` est levée à la lecture. */
function depotEnMemoire(textes: Record<string, string | Error>) {
  const lus: string[] = [];
  const erreurs: string[] = [];
  const journal: string[] = [];
  const acces: Acces = {
    lire: (chemin) => {
      lus.push(chemin);
      const relatif = chemin.replace("/depot/", "");
      if (!Object.hasOwn(textes, relatif)) throw erreurDeLecture("ENOENT");
      const contenu = textes[relatif];
      if (contenu instanceof Error) throw contenu;
      return contenu;
    },
    lister: () => Object.keys(textes),
    historique: () => [],
    anciennesVersions: () => [],
  };
  const sortie: Sortie = { log: (m) => journal.push(m), error: (m) => erreurs.push(m) };
  return { acces, sortie, lus, erreurs, journal };
}

describe("contrôle d’instance — le geste controler <dépôt> --proscrire", () => {
  it("SC-04b — le geste échoue (code 1) en nommant le fichier du contenu qui porte le domaine désigné", async () => {
    const { principal } = await livraison();
    const { acces, sortie, lus, erreurs } = depotEnMemoire({
      "instance.json": instance,
      "src/content/pages/accueil.md": `Réalisé par ${DOMAINE}\n`,
    });

    const code = await principal(["controler", "/depot", "--proscrire", `${DOMAINE},autre-fictif`], acces, sortie);

    expect(code).toBe(1);
    expect(erreurs.join("\n")).toContain("src/content/pages/accueil.md");
    expect(lus).toContain("/depot/src/content/pages/accueil.md");
  });

  it("SC-04d — sans identifiant désigné présent, le geste rend 0", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = depotEnMemoire({
      "instance.json": instance,
      "src/content/pages/accueil.md": "Un site vitrine.\n",
    });

    const code = await principal(["controler", "/depot", "--proscrire", `${DOMAINE},autre-fictif`], acces, sortie);

    expect(code).toBe(0);
    expect(erreurs).toEqual([]);
  });

  it("le contrôle n’ouvre aucun fichier pour composer les proscrits : seuls les fichiers versionnés sont lus", async () => {
    const { principal } = await livraison();
    const { acces, sortie, lus, erreurs } = depotEnMemoire({
      "instance.json": instance,
      "README.md": `Contact : ${INTEGRATEUR}\n`,
    });

    const code = await principal(["controler", "/depot", "--proscrire", INTEGRATEUR], acces, sortie);

    expect(code).toBe(1);
    expect(new Set(lus)).toEqual(new Set(["/depot/README.md", "/depot/instance.json"]));
    expect(erreurs.join("\n")).toContain(INTEGRATEUR);
  });

  it.each<[string, string[]]>([
    ["liste absente", ["controler", "/depot", "--proscrire"]],
    ["forme --proscrire=a", ["controler", "/depot", "--proscrire=a"]],
    ["liste réduite à une virgule", ["controler", "/depot", "--proscrire", ","]],
    ["option avant le dépôt", ["controler", "--proscrire", "a", "/depot"]],
    ["option inconnue", ["controler", "/depot", "--inconnue"]],
  ])("arguments invalides (%s) : le geste rend 2 sans rien lire", async (_nom, argv) => {
    const { principal } = await livraison();
    const { acces, sortie, lus, erreurs } = depotEnMemoire({ "instance.json": instance });

    const code = await principal(argv, acces, sortie);

    expect(code).toBe(2);
    expect(lus).toEqual([]);
    expect(erreurs.length).toBeGreaterThan(0);
  });

  it("un fichier versionné illisible (EACCES) est un refus qui nomme le fichier : le geste rend 1", async () => {
    const { controler } = await livraison();
    const { acces, sortie } = depotEnMemoire({
      "instance.json": instance,
      "README.md": "Un site vitrine.\n",
      "secret.txt": erreurDeLecture("EACCES"),
    });

    const verdict = await controler("/depot", acces, sortie, []);

    expect(verdict.code).toBe(1);
    expect(verdict.refus.map((r) => r.champ)).toEqual(["secret.txt"]);
    expect(verdict.refus[0]?.motif).toContain("EACCES");
    expect(verdict.refus[0]?.motif).not.toContain("lecture impossible");
  });

  it.each(["ENOENT", "EISDIR"])(
    "un chemin listé sans contenu à contrôler (%s) ne produit aucun refus : le geste rend 0",
    async (codeDErreur) => {
      const { controler } = await livraison();
      const { acces, sortie } = depotEnMemoire({
        "instance.json": instance,
        "disparu": erreurDeLecture(codeDErreur),
      });

      const verdict = await controler("/depot", acces, sortie, []);

      expect(verdict).toEqual({ code: 0, refus: [] });
    },
  );
});

/**
 * Ticket 06 (021) — le contrôle refuse un identifiant désigné dans l'auteur, la personne qui a posé
 * l'enregistrement ou le message d'un enregistrement de l'historique. Le jugement
 * (`controlerLHistorique`) reçoit les enregistrements lus par l'accès `historique(dépôt)` ; accès doublé.
 */
interface Enregistrement {
  identifiant: string;
  auteurNom: string;
  auteurAdresse: string;
  poseurNom: string;
  poseurAdresse: string;
  message: string;
}

const NEUTRE = {
  auteurNom: IDENTITE_DE_LIVRAISON.nom,
  auteurAdresse: IDENTITE_DE_LIVRAISON.adresse,
  poseurNom: IDENTITE_DE_LIVRAISON.nom,
  poseurAdresse: IDENTITE_DE_LIVRAISON.adresse,
};

function enregistrement(identifiant: string, surcharge: Partial<Enregistrement> = {}): Enregistrement {
  return { identifiant, ...NEUTRE, message: "Préparation du dépôt", ...surcharge };
}

describe("contrôle d’instance — l’historique", () => {
  it.each<[string, Partial<Enregistrement>, string]>([
    ["le nom de l’auteur", { auteurNom: `Jean ${INTEGRATEUR}` }, "auteur"],
    ["l’adresse de l’auteur", { auteurAdresse: `jean@${DOMAINE}` }, "auteur"],
    ["le nom de la personne qui l’a posé", { poseurNom: `Jean ${INTEGRATEUR}` }, "posé"],
    ["l’adresse de la personne qui l’a posé", { poseurAdresse: `jean@${DOMAINE}` }, "posé"],
  ])("SC-06a — un identifiant dans %s refuse, enregistrement et identifiant désignés", (_lieu, surcharge, endroit) => {
    const proscrit = "auteurNom" in surcharge || "poseurNom" in surcharge ? INTEGRATEUR : DOMAINE;
    const refus = controlerLHistorique([enregistrement("abc1234"), enregistrement("def5678", surcharge)], [proscrit]);
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).toContain("historique");
    expect(refus[0]?.champ).toContain("def5678");
    expect(refus[0]?.motif).toContain(proscrit);
    expect(refus[0]?.motif).toContain(endroit);
    expect(messages(refus)).not.toContain("abc1234");
  });

  it("SC-06b — un identifiant dans le message refuse, enregistrement et identifiant désignés", () => {
    const refus = controlerLHistorique(
      [enregistrement("abc1234", { message: `Merci à ${INTEGRATEUR} pour la mise en place` })],
      [INTEGRATEUR],
    );
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).toContain("historique");
    expect(refus[0]?.champ).toContain("abc1234");
    expect(refus[0]?.motif).toContain(INTEGRATEUR);
    expect(refus[0]?.motif).toContain("message");
  });

  it("SC-06b — le refus ne recopie aucun contenu de l’historique (séquence d’échappement du message)", () => {
    const message = `\u001b]0;titre piégé\u0007 ${INTEGRATEUR} suite`;
    const refus = controlerLHistorique([enregistrement("abc1234", { message })], [INTEGRATEUR]);
    expect(refus).toHaveLength(1);
    const sortie = messages(refus);
    expect(sortie).not.toContain("\u001b");
    expect(sortie).not.toContain("titre piégé");
    expect(sortie).not.toContain("suite");
  });

  it("SC-06c — un enregistrement de la branche des images seul porte l’identifiant : refus qui le désigne", () => {
    // L'accès `git log --all` rend les enregistrements de toutes les branches, images comprises.
    const refus = controlerLHistorique(
      [enregistrement("aaa1111"), enregistrement("bbb2222"), enregistrement("img3333", { auteurAdresse: `x@${DOMAINE}` })],
      [DOMAINE],
    );
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).toContain("img3333");
  });

  it("SC-06d — l’identifiant dans l’auteur avec une autre casse refuse de la même façon", () => {
    const refus = controlerLHistorique(
      [enregistrement("abc1234", { auteurNom: INTEGRATEUR.toUpperCase() })],
      [INTEGRATEUR],
    );
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).toContain("abc1234");
    expect(refus[0]?.motif).toContain(INTEGRATEUR);
  });

  it("SC-06d — la casse du proscrit désigné est indifférente ; le refus le rend tel que reçu", () => {
    const refus = controlerLHistorique(
      [enregistrement("abc1234", { auteurNom: INTEGRATEUR })],
      [INTEGRATEUR.toUpperCase()],
    );
    expect(refus).toHaveLength(1);
    expect(refus[0]?.motif).toContain(INTEGRATEUR.toUpperCase());
  });

  it("SC-06e — enregistrements à l’identité neutre, identifiants absents : aucun refus", () => {
    const refus = controlerLHistorique(
      [enregistrement("abc1234"), enregistrement("def5678", { message: "Publication" })],
      [INTEGRATEUR, DOMAINE],
    );
    expect(refus).toEqual([]);
  });

  it("SC-06e — historique vide (dépôt sans enregistrement) : aucun refus", () => {
    expect(controlerLHistorique([], [INTEGRATEUR])).toEqual([]);
  });

  it("SC-06e — liste de proscrits vide : aucun refus", () => {
    expect(controlerLHistorique([enregistrement("abc1234", { auteurNom: INTEGRATEUR })], [])).toEqual([]);
  });
});

describe("contrôle d’instance — le geste lit l’historique", () => {
  function avecHistorique(historique: () => unknown) {
    const depot = depotEnMemoire({ "instance.json": instance, "README.md": "Un site vitrine.\n" });
    const ecritures: string[] = [];
    const appels: string[] = [];
    const acces: Acces = {
      ...depot.acces,
      historique: (...args) => {
        appels.push(args.join(" "));
        return historique();
      },
      ecrire: (chemin) => ecritures.push(chemin),
      executer: (commande) => ecritures.push(commande),
    };
    return { ...depot, acces, ecritures, appels };
  }

  it("SC-06a — le geste échoue (code 1) en désignant l’enregistrement et l’identifiant de l’auteur", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs, appels } = avecHistorique(() => [
      enregistrement("abc1234", { auteurNom: `Jean ${INTEGRATEUR}` }),
    ]);

    const code = await principal(["controler", "/depot", "--proscrire", INTEGRATEUR], acces, sortie);

    expect(code).toBe(1);
    expect(appels).toEqual(["/depot"]);
    expect(erreurs.join("\n")).toContain("abc1234");
    expect(erreurs.join("\n")).toContain(INTEGRATEUR);
  });

  it("SC-06b — le geste échoue (code 1) quand seul le message porte l’identifiant", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = avecHistorique(() => [
      enregistrement("abc1234", { message: `par ${INTEGRATEUR}` }),
    ]);

    const code = await principal(["controler", "/depot", "--proscrire", INTEGRATEUR], acces, sortie);

    expect(code).toBe(1);
    expect(erreurs.join("\n")).toContain("abc1234");
  });

  it("SC-06e — historique à l’identité neutre, identifiants absents : le geste rend 0", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = avecHistorique(() => [enregistrement("abc1234")]);

    const code = await principal(["controler", "/depot", "--proscrire", `${INTEGRATEUR},${DOMAINE}`], acces, sortie);

    expect(code).toBe(0);
    expect(erreurs).toEqual([]);
  });

  it.each<[string, () => unknown]>([
    ["lecture qui échoue", () => {
      throw new Error("git log a échoué");
    }],
    ["lecture rejetée", () => Promise.reject(new Error("git log a échoué"))],
  ])("SC-06f — historique illisible (%s) : le contrôle échoue en le disant, sans le tenir pour propre", async (_nom, historique) => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = avecHistorique(historique);

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(verdict.refus.some((r) => r.champ.includes("historique"))).toBe(true);
    expect(erreurs.join("\n").toLowerCase()).toContain("historique");
    expect(erreurs.join("\n")).not.toContain("git log a échoué");
  });

  it("SC-06g — que le contrôle refuse ou non, aucune écriture n’est demandée à l’enveloppe", async () => {
    const { controler } = await livraison();
    for (const enregistrements of [[enregistrement("abc1234")], [enregistrement("abc1234", { message: INTEGRATEUR })]]) {
      const { acces, sortie, ecritures } = avecHistorique(() => enregistrements);
      await controler("/depot", acces, sortie, [INTEGRATEUR]);
      expect(ecritures).toEqual([]);
    }
  });

  it("l’historique n’est lu que si --proscrire est donné", async () => {
    const { controler } = await livraison();
    const { acces, sortie, appels } = avecHistorique(() => [enregistrement("abc1234", { message: INTEGRATEUR })]);

    const verdict = await controler("/depot", acces, sortie, []);

    expect(appels).toEqual([]);
    expect(verdict.code).toBe(0);
  });
});

/**
 * Ticket 07 (021) — le contrôle lit chaque ancienne version de chaque fichier, sur toutes les branches
 * (images comprises), et refuse un identifiant désigné ou une valeur de forme de clé d'accès qu'une
 * version enregistrée a portés. Le jugement (`controlerLesAnciennesVersions`) reçoit les versions lues
 * par l'accès `anciennesVersions(dépôt)` : chemin + texte, un contenu distinct une seule fois. Accès doublé.
 */
const VALEUR_DE_CLE = cle.githubFin;

describe("contrôle d’instance — les anciennes versions", () => {
  it("SC-07a — un fichier qui a porté l’identifiant puis l’a perdu : refus qui nomme le fichier et dit « ancienne version »", () => {
    const refus = controlerLesAnciennesVersions(
      [{ chemin: "src/content/pages/accueil.md", texte: `Réalisé par ${INTEGRATEUR}\n` }],
      [INTEGRATEUR],
    );
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).toContain("src/content/pages/accueil.md");
    expect(messages(refus)).toContain("ancienne version");
    expect(messages(refus)).toContain(INTEGRATEUR);
  });

  it("SC-07a — la casse de l’identifiant est indifférente dans une ancienne version", () => {
    const refus = controlerLesAnciennesVersions(
      [{ chemin: "README.md", texte: `Contact : ${INTEGRATEUR.toUpperCase()}\n` }],
      [INTEGRATEUR],
    );
    expect(refus).toHaveLength(1);
    expect(messages(refus)).toContain("README.md");
  });

  it("SC-07c — une ancienne version d’un fichier de la branche des images porte l’identifiant : refus qui nomme le fichier", () => {
    const refus = controlerLesAnciennesVersions(
      [
        { chemin: "README.md", texte: "Un site vitrine.\n" },
        { chemin: "medias/photo-atelier.json", texte: `{"legende":"${DOMAINE}"}` },
      ],
      [DOMAINE],
    );
    expect(refus).toHaveLength(1);
    expect(messages(refus)).toContain("medias/photo-atelier.json");
    expect(messages(refus)).not.toContain("README.md");
  });

  it.each(Object.entries(cle))(
    "SC-07d — une ancienne version qui a porté une valeur de forme %s : refus qui nomme le fichier et la ligne, dit « ancienne version », sans reproduire la valeur",
    (_forme, valeur) => {
      const refus = controlerLesAnciennesVersions(
        [{ chemin: "config/ci.yml", texte: `a: 1\nb: 2\njeton: ${valeur}\n` }],
        [],
      );
      const sortie = messages(refus);
      expect(refus.length).toBeGreaterThan(0);
      expect(sortie).toContain("config/ci.yml");
      expect(sortie).toContain("ancienne version");
      expect(sortie).toMatch(/\b3\b/);
      expect(sortie).not.toContain(valeur);
      for (let i = 0; i + 6 <= valeur.length; i++) {
        expect(sortie).not.toContain(valeur.slice(i, i + 6));
      }
    },
  );

  it("SC-07f — aucune version ne porte de valeur de cette forme : aucun refus au titre de l’historique", () => {
    const refus = controlerLesAnciennesVersions(
      [
        { chemin: "README.md", texte: "ghp_ est un préfixe ; github_pat_ aussi.\n" },
        { chemin: "src/content/pages/accueil.md", texte: "Bienvenue.\n" },
      ],
      [INTEGRATEUR],
    );
    expect(refus).toEqual([]);
  });

  it("SC-07f — aucune ancienne version (dépôt sans enregistrement) : aucun refus", () => {
    expect(controlerLesAnciennesVersions([], [INTEGRATEUR])).toEqual([]);
  });

  it("SC-07f — liste de proscrits vide et aucune clé : aucun refus", () => {
    expect(controlerLesAnciennesVersions([{ chemin: "README.md", texte: `${INTEGRATEUR}\n` }], [])).toEqual([]);
  });
});

describe("contrôle d’instance — le geste lit les anciennes versions", () => {
  function avecAnciennes(
    anciennes: () => unknown,
    textes: Record<string, string> = { "instance.json": instance, "README.md": "Un site vitrine.\n" },
  ) {
    const depot = depotEnMemoire(textes);
    const ecritures: string[] = [];
    const appels: string[] = [];
    const acces: Acces = {
      ...depot.acces,
      anciennesVersions: (...args) => {
        appels.push(args.join(" "));
        return anciennes();
      },
      ecrire: (chemin) => ecritures.push(chemin),
      executer: (commande) => ecritures.push(commande),
    };
    return { ...depot, acces, ecritures, appels };
  }

  it("SC-07a — le geste échoue (code 1) en nommant le fichier et « ancienne version »", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs, appels } = avecAnciennes(() => [
      { chemin: "src/content/pages/accueil.md", texte: `par ${INTEGRATEUR}\n` },
    ]);

    const code = await principal(["controler", "/depot", "--proscrire", INTEGRATEUR], acces, sortie);

    expect(code).toBe(1);
    expect(appels).toEqual(["/depot"]);
    expect(erreurs.join("\n")).toContain("src/content/pages/accueil.md");
    expect(erreurs.join("\n")).toContain("ancienne version");
  });

  it("SC-07b — un fichier supprimé du dépôt qui portait l’identifiant : le geste échoue en nommant le fichier", async () => {
    const { controler } = await livraison();
    // « notes.md » n'est plus listé parmi les fichiers versionnés : seule l'ancienne version le porte.
    const { acces, sortie, erreurs } = avecAnciennes(() => [{ chemin: "notes.md", texte: `à ${INTEGRATEUR}\n` }]);

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(erreurs.join("\n")).toContain("notes.md");
    expect(erreurs.join("\n")).toContain("ancienne version");
  });

  it("SC-07c — la branche des images : une ancienne version d’un de ses fichiers refuse le geste en le nommant", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = avecAnciennes(() => [
      { chemin: "medias/photo-atelier.json", texte: `{"legende":"${DOMAINE}"}` },
    ]);

    const verdict = await controler("/depot", acces, sortie, [DOMAINE]);

    expect(verdict.code).toBe(1);
    expect(erreurs.join("\n")).toContain("medias/photo-atelier.json");
  });

  it("SC-07d — une clé retirée : le geste échoue, nomme le fichier et la version ancienne, sans la valeur", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = avecAnciennes(() => [
      { chemin: "config/ci.yml", texte: `jeton: ${VALEUR_DE_CLE}\n` },
    ]);

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    const sortieErreurs = erreurs.join("\n");
    expect(sortieErreurs).toContain("config/ci.yml");
    expect(sortieErreurs).toContain("ancienne version");
    for (let i = 0; i + 6 <= VALEUR_DE_CLE.length; i++) {
      expect(sortieErreurs).not.toContain(VALEUR_DE_CLE.slice(i, i + 6));
    }
  });

  it("SC-07d — un chemin qui porte une séquence d’échappement sort échappé, jamais recopié tel quel", async () => {
    const { controler } = await livraison();
    const versions = [{ chemin: "a\u001b[2Jb.yml", texte: `jeton: ${VALEUR_DE_CLE}\n` }];
    const { acces, sortie, erreurs } = avecAnciennes(() => versions);

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    const sortieErreurs = erreurs.join("\n");
    expect(sortieErreurs).not.toContain("\u001b");
    expect(sortieErreurs).toContain("a\\x1b[2Jb.yml");
    const refus = controlerLesAnciennesVersions(versions, [INTEGRATEUR]);
    expect(refus).toHaveLength(1);
    expect(refus[0]?.champ).not.toContain("\u001b");
    expect(refus[0]?.champ).toContain("a\\x1b[2Jb.yml");
  });

  it("SC-07e — sans identifiant désigné, les anciennes versions sont tout de même lues et une clé refuse", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs, appels } = avecAnciennes(() => [
      { chemin: "config/ci.yml", texte: `jeton: ${VALEUR_DE_CLE}\n` },
    ]);

    const verdict = await controler("/depot", acces, sortie, []);

    expect(appels).toEqual(["/depot"]);
    expect(verdict.code).toBe(1);
    expect(erreurs.join("\n")).toContain("config/ci.yml");
  });

  it("SC-07f — aucune clé dans aucune version : le geste rend 0 et n’émet aucun refus au titre de l’historique", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = avecAnciennes(() => [
      { chemin: "README.md", texte: "Un site vitrine.\n" },
      { chemin: "medias/photo.json", texte: "{}" },
    ]);

    const code = await principal(["controler", "/depot", "--proscrire", `${INTEGRATEUR},${DOMAINE}`], acces, sortie);

    expect(code).toBe(0);
    expect(erreurs).toEqual([]);
  });

  it("un contenu identique à celui d’un fichier courant n’est pas rejugé : un seul refus pour ce fichier", async () => {
    const { controler } = await livraison();
    const texte = `Réalisé par ${INTEGRATEUR}\n`;
    const { acces, sortie, erreurs } = avecAnciennes(() => [{ chemin: "README.md", texte }], {
      "instance.json": instance,
      "README.md": texte,
    });

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(erreurs.filter((e) => e.includes("README.md"))).toHaveLength(1);
  });

  it.each<[string, () => unknown]>([
    [
      "lecture qui échoue",
      () => {
        throw new Error("git cat-file a échoué");
      },
    ],
    ["lecture rejetée", () => Promise.reject(new Error("git cat-file a échoué"))],
  ])("SC-07f — anciennes versions illisibles (%s) : le contrôle échoue en le disant", async (_nom, anciennes) => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = avecAnciennes(anciennes);

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(erreurs.join("\n")).toContain("ancienne");
    expect(erreurs.join("\n")).not.toContain("git cat-file a échoué");
  });

  it("aucune écriture n’est demandée à l’enveloppe, que le contrôle refuse ou non", async () => {
    const { controler } = await livraison();
    for (const versions of [[], [{ chemin: "a.md", texte: INTEGRATEUR }]]) {
      const { acces, sortie, ecritures } = avecAnciennes(() => versions);
      await controler("/depot", acces, sortie, [INTEGRATEUR]);
      expect(ecritures).toEqual([]);
    }
  });
});

/** Un dépôt en mémoire auquel manquent les moyens d’accès nommés. */
function sans(...moyens: ("lister" | "historique" | "anciennesVersions")[]) {
  const depot = depotEnMemoire({ "instance.json": instance, "README.md": "Un site vitrine.\n" });
  const acces: Acces = Object.fromEntries(Object.entries(depot.acces).filter(([nom]) => !(moyens as string[]).includes(nom)));
  return { ...depot, acces };
}

describe("contrôle d’instance — un point non joué fait échouer le contrôle", () => {
  const VERSIONS_MANQUANTES = "anciennes versions : non contrôlées";
  const HISTORIQUE_MANQUANT = "historique : non contrôlé";

  function lignes(erreurs: string[]): string {
    return erreurs.join("\n");
  }

  it("SC-02a — sans le moyen de lire les anciennes versions, le contrôle échoue en le disant, sans autre refus", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs, journal } = sans("anciennesVersions");

    const verdict = await controler("/depot", acces, sortie, []);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(1);
    expect(lignes(erreurs)).toContain(VERSIONS_MANQUANTES);
    expect(lignes(journal)).not.toContain("prêt");
  });

  it("SC-02a — le manque se lit aussi par le geste en ligne de commande : code 1", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = sans("anciennesVersions");

    const code = await principal(["controler", "/depot"], acces, sortie);

    expect(code).toBe(1);
    expect(lignes(erreurs)).toContain(VERSIONS_MANQUANTES);
  });

  it("SC-02a — les deux moyens présents, rien d’autre refusé : le contrôle rend « prêt »", async () => {
    const { controler } = await livraison();
    const { acces, sortie } = sans();

    expect(await controler("/depot", acces, sortie, [INTEGRATEUR])).toEqual({ code: 0, refus: [] });
  });

  it("SC-02b — identifiants désignés, sans le moyen de lire l’historique : le contrôle échoue en le disant", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("historique");

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(1);
    expect(lignes(erreurs)).toContain(HISTORIQUE_MANQUANT);
    expect(lignes(erreurs)).not.toContain(VERSIONS_MANQUANTES);
  });

  it("SC-02b — des identifiants blancs ne comptent pas comme désignés : pas de refus d’historique", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("historique");

    const verdict = await controler("/depot", acces, sortie, [" ", ""]);

    expect(verdict).toEqual({ code: 0, refus: [] });
    expect(lignes(erreurs)).not.toContain(HISTORIQUE_MANQUANT);
  });

  it("SC-02c — sans identifiant désigné et sans moyen de lire l’historique, anciennes versions lisibles : aucun refus d’historique", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("historique");

    const verdict = await controler("/depot", acces, sortie, []);

    expect(verdict).toEqual({ code: 0, refus: [] });
    expect(lignes(erreurs)).not.toContain("historique");
  });

  it("SC-02c — sans les deux moyens et sans identifiant : seul le refus des anciennes versions", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("historique", "anciennesVersions");

    const verdict = await controler("/depot", acces, sortie, []);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(1);
    expect(lignes(erreurs)).toContain(VERSIONS_MANQUANTES);
    expect(lignes(erreurs)).not.toContain(HISTORIQUE_MANQUANT);
  });

  it("SC-02b — sans les deux moyens et avec identifiants : les deux manques sont refusés ensemble", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("historique", "anciennesVersions");

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(2);
    expect(lignes(erreurs)).toContain(VERSIONS_MANQUANTES);
    expect(lignes(erreurs)).toContain(HISTORIQUE_MANQUANT);
  });

  it("SC-02d — sans le moyen de lire les anciennes versions, un fichier porteur d’un identifiant est nommé avec le manque", async () => {
    const { controler } = await livraison();
    const depot = depotEnMemoire({ "instance.json": instance, "README.md": `Contact : ${INTEGRATEUR}\n` });
    const acces: Acces = { lire: depot.acces.lire, lister: depot.acces.lister, historique: depot.acces.historique };

    const verdict = await controler("/depot", acces, depot.sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(lignes(depot.erreurs)).toContain("README.md");
    expect(lignes(depot.erreurs)).toContain(VERSIONS_MANQUANTES);
  });

  it("SC-02a — le contrôle sans moyen n’écrit rien et n’exécute rien", async () => {
    const { controler } = await livraison();
    const depot = sans("historique", "anciennesVersions");
    const ecritures: string[] = [];
    const acces: Acces = {
      ...depot.acces,
      ecrire: (chemin) => ecritures.push(chemin),
      executer: (commande) => ecritures.push(commande),
    };

    await controler("/depot", acces, depot.sortie, [INTEGRATEUR]);

    expect(ecritures).toEqual([]);
  });
});

describe("contrôle d’instance — sans le moyen de lister les fichiers versionnés", () => {
  const FICHIERS_MANQUANTS = "fichiers versionnés : non contrôlés";
  const VERSIONS_MANQUANTES = "anciennes versions : non contrôlées";
  const HISTORIQUE_MANQUANT = "historique : non contrôlé";

  it("SC-05a — sans le moyen de lister, le contrôle échoue en le disant et ne rend pas « prêt »", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs, journal } = sans("lister");

    const verdict = await controler("/depot", acces, sortie, []);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(1);
    expect(erreurs.join("\n")).toContain(FICHIERS_MANQUANTS);
    expect(journal.join("\n")).not.toContain("prêt");
  });

  it("SC-05a — le manque se lit aussi par le geste en ligne de commande : code 1", async () => {
    const { principal } = await livraison();
    const { acces, sortie, erreurs } = sans("lister");

    const code = await principal(["controler", "/depot"], acces, sortie);

    expect(code).toBe(1);
    expect(erreurs.join("\n")).toContain(FICHIERS_MANQUANTS);
  });

  it("SC-05a — avec identifiants désignés, les trois manques sont refusés ensemble", async () => {
    const { controler } = await livraison();
    const { acces, sortie, erreurs } = sans("lister", "historique", "anciennesVersions");

    const verdict = await controler("/depot", acces, sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(verdict.refus).toHaveLength(3);
    const texte = erreurs.join("\n");
    expect(texte).toContain(FICHIERS_MANQUANTS);
    expect(texte).toContain(VERSIONS_MANQUANTES);
    expect(texte).toContain(HISTORIQUE_MANQUANT);
  });

  it("SC-05a — sans lister, une ancienne version porteuse d’un identifiant est nommée avec le manque", async () => {
    const { controler } = await livraison();
    const depot = depotEnMemoire({ "instance.json": instance });
    const acces: Acces = {
      lire: depot.acces.lire,
      historique: depot.acces.historique,
      anciennesVersions: () => [{ chemin: "ancien.md", texte: `Contact : ${INTEGRATEUR}\n` }],
    };

    const verdict = await controler("/depot", acces, depot.sortie, [INTEGRATEUR]);

    expect(verdict.code).toBe(1);
    expect(depot.erreurs.join("\n")).toContain("ancien.md");
    expect(depot.erreurs.join("\n")).toContain(FICHIERS_MANQUANTS);
  });

  it("SC-05a — les trois moyens présents, rien d’autre refusé : le contrôle rend « prêt »", async () => {
    const { controler } = await livraison();
    const { acces, sortie } = sans();

    expect(await controler("/depot", acces, sortie, [INTEGRATEUR])).toEqual({ code: 0, refus: [] });
  });
});
