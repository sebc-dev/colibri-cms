/**
 * Ticket 09 (020-deploiement-instance-client) — l'inventaire de livraison.
 * La composition est une fonction pure (liste déclarée + observations -> texte) ;
 * le geste `inventaire` de l'outil de livraison relève les observations par
 * l'exécuteur de commandes, doublé par des sorties enregistrées : la frontière
 * est mockée, pas la logique. Oracle : les lignes du fichier produit.
 */
import { describe, it, expect, vi } from "vitest";
import {
  ENTREES_DECLAREES,
  composerLInventaire,
  type Observations,
} from "../../src/platform/instance/inventaire.ts";
import { deriverConfigurationDeDeploiement } from "../../src/platform/instance/configuration-de-deploiement.ts";

const CONFIGURATION = import.meta.glob<string>("/wrangler.jsonc", {
  query: "?raw",
  import: "default",
  eager: true,
});

const CLIENT = "boulangerie-martin";
const AUTRE = "integrateur-tiers";
/** Le client sur le compte de la plateforme : une adresse, pas son nom de compte du dépôt. */
const ADRESSE_DU_CLIENT = "martin@boulangerie-martin.example";
const MEMBRE_TIERS = "tiers@exemple.fr";
const SECRETS_ATTENDUS = ["EXPEDITEUR_CODE_CONNEXION", "JETON_DEPOT", "JETON_ADRESSES_EMAIL", "COLIBRI_CLE_LECTURE_DEPOT"];
const JOUR = "2026-11-24";

function observations(surcharge: Partial<Observations> = {}): Observations {
  return {
    secretsPoses: ["JETON_DEPOT", "JETON_ADRESSES_EMAIL", "COLIBRI_CLE_LECTURE_DEPOT"],
    base: "colibri",
    declencheur: "17 4 * * 1",
    domaine: "boulangerie-martin.fr",
    client: CLIENT,
    clientDuCompte: ADRESSE_DU_CLIENT,
    membresDuCompte: [ADRESSE_DU_CLIENT],
    collaborateursDuDepot: [CLIENT],
    ...surcharge,
  };
}

function compose(surcharge: Partial<Observations> = {}): string {
  return composerLInventaire(ENTREES_DECLAREES, observations(surcharge), JOUR);
}

function lignesDe(texte: string, nom: string): string[] {
  return texte.split("\n").filter((ligne) => ligne.includes(nom));
}

function ligneDe(texte: string, nom: string): string {
  const lignes = lignesDe(texte, nom);
  expect(lignes, `une ligne exactement pour ${nom}`).toHaveLength(1);
  return lignes[0];
}

/** Les noms de liaison de la configuration de déploiement effective. */
function liaisonsEffectives(): string[] {
  const brut = Object.values(CONFIGURATION)[0]
    .split("\n")
    .filter((l) => !l.trimStart().startsWith("//"))
    .join("\n")
    .replace(/,(\s*[}\]])/g, "$1");
  const produite = JSON.parse(brut) as Record<string, unknown>;
  const effective = deriverConfigurationDeDeploiement(produite, { domain: "boulangerie-martin.fr" }) as {
    d1_databases: { binding: string }[];
    send_email: { name: string }[];
    assets: { binding: string };
  };
  return [
    ...effective.d1_databases.map((b) => b.binding),
    ...effective.send_email.map((b) => b.name),
    effective.assets.binding,
  ];
}

describe("la liste déclarée et sa composition", () => {
  it("SC-09a — une ligne pour chaque clé lue à l'exécution ou à la construction et pour chaque liaison de la configuration effective", () => {
    const texte = compose();
    const liaisons = liaisonsEffectives();
    expect(liaisons).toEqual(expect.arrayContaining(["DB", "ASSETS", "EXPEDITEUR_CODE_CONNEXION"]));
    for (const nom of [...SECRETS_ATTENDUS, ...liaisons]) {
      expect(lignesDe(texte, nom), nom).toHaveLength(1);
    }
    for (const entree of ENTREES_DECLAREES) {
      expect(entree.geste.length, entree.nom).toBeGreaterThan(0);
      expect(entree.lieu.length, entree.nom).toBeGreaterThan(0);
      expect(entree.portee.length, entree.nom).toBeGreaterThan(0);
      expect(typeof entree.gratuit, entree.nom).toBe("boolean");
    }
  });

  it("SC-09b — sur des clés de valeur connue, ni la valeur ni aucun fragment n'entre dans l'inventaire", () => {
    const valeurs = ["jt_Zx81QwErTy92LmNpAs", "adr_Ko77PlMnBv33CxZa", "cle_Hg55FdSaQw11ErTy"];
    const texte = compose({
      secretsPoses: ["JETON_DEPOT", "JETON_ADRESSES_EMAIL", "COLIBRI_CLE_LECTURE_DEPOT"],
    });
    for (const valeur of valeurs) {
      for (let debut = 0; debut + 6 <= valeur.length; debut += 1) {
        expect(texte).not.toContain(valeur.slice(debut, debut + 6));
      }
    }
  });

  it("SC-09c — avec le code de secours en place, l'inventaire n'en dit rien : ni code, ni empreinte, ni table", () => {
    const empreinte = "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
    const code = "0123456789ABCDEFGHJKMNPQRS";
    const texte = compose({ secretsPoses: [...SECRETS_ATTENDUS, "CODE_DE_SECOURS"] });
    expect(texte).not.toContain(empreinte);
    expect(texte).not.toContain(code);
    expect(texte).not.toMatch(/[0-9a-f]{32,}/i);
    expect(ligneDe(texte, "CODE_DE_SECOURS")).toMatch(/inconnu du produit/);
    expect(ENTREES_DECLAREES.map((e) => e.nom.toLowerCase()).join(" ")).not.toMatch(/secours|reprise|empreinte/);
  });

  it("SC-09d — une clé posée que le produit ne lit pas est signalée inconnue du produit", () => {
    const texte = compose({ secretsPoses: [...SECRETS_ATTENDUS, "CLE_ORPHELINE"] });
    expect(ligneDe(texte, "CLE_ORPHELINE")).toMatch(/inconnu du produit/);
    expect(ligneDe(texte, "JETON_DEPOT")).not.toMatch(/inconnu du produit/);
  });

  it("SC-09e — une clé que le produit lit et qui n'est pas posée est absente, avec le geste que son absence refuse", () => {
    const texte = compose({ secretsPoses: ["JETON_DEPOT", "COLIBRI_CLE_LECTURE_DEPOT"] });
    const ligne = ligneDe(texte, "JETON_ADRESSES_EMAIL");
    const entree = ENTREES_DECLAREES.find((e) => e.nom === "JETON_ADRESSES_EMAIL");
    expect(entree).toBeDefined();
    expect(ligne).toMatch(/absent/);
    expect(ligne).toContain(entree?.geste);
    expect(ligneDe(texte, "JETON_DEPOT")).toMatch(/posé/);
    expect(ligneDe(texte, "JETON_DEPOT")).not.toMatch(/absent/);
  });

  it("SC-09e — aucune clé posée : chaque clé attendue est absente", () => {
    const texte = compose({ secretsPoses: [] });
    for (const nom of SECRETS_ATTENDUS) {
      expect(ligneDe(texte, nom), nom).toMatch(/absent/);
    }
  });

  it("SC-09f — un membre et un collaborateur qui ne sont pas le client sont à retirer ; le client ne l'est pas", () => {
    const texte = compose({
      membresDuCompte: [ADRESSE_DU_CLIENT, MEMBRE_TIERS],
      collaborateursDuDepot: [CLIENT, AUTRE],
    });
    expect(ligneDe(texte, MEMBRE_TIERS)).toMatch(/à retirer/);
    expect(ligneDe(texte, AUTRE)).toMatch(/à retirer/);
    expect(ligneDe(texte, ADRESSE_DU_CLIENT)).toMatch(/membre du compte.*le client/);
    expect(ligneDe(texte, `| ${CLIENT} |`)).toMatch(/collaborateur du dépôt.*le client/);
  });

  it("SC-09f — le client est reconnu parmi les membres par son adresse, casse et espaces de bord ignorés, jamais par son nom de compte du dépôt", () => {
    const texte = compose({
      clientDuCompte: "  Martin@Boulangerie-Martin.example ",
      membresDuCompte: [ADRESSE_DU_CLIENT, CLIENT],
    });
    expect(ligneDe(texte, ADRESSE_DU_CLIENT)).toMatch(/le client/);
    expect(ligneDe(texte, `| membre du compte | ${CLIENT} |`)).toMatch(/à retirer/);
  });

  it("SC-09f — aucun autre que le client : rien n'est à retirer", () => {
    const texte = compose();
    expect(texte).not.toMatch(/tiers@exemple\.fr|integrateur-tiers/);
    expect(texte.match(/à retirer/g) ?? []).toHaveLength(0);
  });
});

interface CommandeLancee {
  commande: string;
  args: string[];
}

const VALEURS_CONNUES = {
  JETON_DEPOT: "jt_Zx81QwErTy92LmNpAs",
  JETON_ADRESSES_EMAIL: "adr_Ko77PlMnBv33CxZa",
  CLE_ORPHELINE: "orph_Uy66TrEwQa44PoIu",
};

type Lecture = "secrets" | "bases" | "membres" | "collaborateurs";
interface Reponse {
  code: number;
  stdout: string;
  stderr: string;
  introuvable?: boolean;
}

function lectureDe(commande: string, args: string[]): Lecture {
  if (commande === "gh") return "collaborateurs";
  if (commande === "interroger") return "membres";
  return args.includes("secret") ? "secrets" : "bases";
}

const REPONSES: Record<Lecture, string> = {
  collaborateurs: JSON.stringify([{ login: CLIENT }, { login: AUTRE }]),
  secrets: JSON.stringify(
    Object.entries(VALEURS_CONNUES).map(([name, value]) => ({ name, type: "secret_text", value })),
  ),
  bases: JSON.stringify([{ name: "colibri", uuid: "0123456789abcdef0123456789abcdef" }]),
  // Forme de l'API de la plateforme : les membres sont rendus par leur adresse.
  membres: JSON.stringify({
    success: true,
    result: [{ user: { email: ADRESSE_DU_CLIENT } }, { user: { email: MEMBRE_TIERS } }],
  }),
};

/** Réponse valide de la lecture des horaires du déclencheur (chemin finissant par /schedules). */
const HORAIRES_EN_SERVICE = JSON.stringify({ success: true, result: { schedules: [{ cron: "17 4 * * 1" }] } });

/** Sorties enregistrées ; `surcharge` remplace la réponse d'une seule lecture. */
function executeurEnregistre(surcharge: Partial<Record<Lecture, Partial<Reponse>>> = {}) {
  const lancees: CommandeLancee[] = [];
  const executer = (commande: string, args: string[]): Promise<Reponse> => {
    lancees.push({ commande, args });
    const lecture = lectureDe(commande, args);
    return Promise.resolve({ code: 0, stdout: REPONSES[lecture], stderr: "", ...surcharge[lecture] });
  };
  /** L'accès interroger (lecture HTTP des membres) : consigné comme une commande, rendu comme elle. */
  const interroger = (chemin: string): Promise<Reponse> => {
    lancees.push({ commande: "interroger", args: [chemin] });
    if (chemin.endsWith("/schedules")) return Promise.resolve({ code: 0, stdout: HORAIRES_EN_SERVICE, stderr: "" });
    return Promise.resolve({ code: 0, stdout: REPONSES.membres, stderr: "", ...surcharge.membres });
  };
  return { executer, interroger, lancees };
}

const CLE_FACTICE = "cle_Fake0000HarnaisAa";

/** Pose une clé factice dans l'environnement du poste le temps du geste, puis la restitue. */
async function avecCleFactice<T>(travail: () => Promise<T>): Promise<T> {
  const memoire = globalThis.process.env.CLOUDFLARE_API_TOKEN;
  globalThis.process.env.CLOUDFLARE_API_TOKEN = CLE_FACTICE;
  try {
    return await travail();
  } finally {
    if (memoire === undefined) delete globalThis.process.env.CLOUDFLARE_API_TOKEN;
    else globalThis.process.env.CLOUDFLARE_API_TOKEN = memoire;
  }
}

const INSTANCE = {
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: `${CLIENT}/site`,
  compteCloudflare: "fedcba9876543210fedcba9876543210",
};

type Geste = (
  depot: string,
  adresseDuClient: string,
  acces: Record<string, unknown>,
  sortie?: { log: (m: string) => void; error: (m: string) => void },
) => Promise<{ code: number; chemin?: string }>;

/** Joue le geste sur des accès doublés et rend ce qu'il a écrit, dit et lancé. */
async function jouer(
  options: {
    instance?: Record<string, unknown>;
    adresse?: string;
    surcharge?: Partial<Record<Lecture, Partial<Reponse>>>;
  } = {},
) {
  const { inventaire } = (await import("../../scripts/livraison.mjs")) as { inventaire: Geste };
  const { executer, interroger, lancees } = executeurEnregistre(options.surcharge);
  const ecritures: { chemin: string; contenu: string }[] = [];
  const erreurs: string[] = [];
  const resultat = await avecCleFactice(() =>
    inventaire(
      "/depot",
      options.adresse ?? ADRESSE_DU_CLIENT,
      {
        lire: () => Promise.resolve(JSON.stringify(options.instance ?? INSTANCE)),
        executer,
        interroger,
        ecrire: (chemin: string, contenu: string) => {
          ecritures.push({ chemin, contenu });
          return Promise.resolve();
        },
        maintenant: () => new Date("2026-11-24T10:00:00Z"),
      },
      { log: () => undefined, error: (m: string) => erreurs.push(m) },
    ),
  );
  return { resultat, ecritures, erreurs, lancees };
}

describe("le geste inventaire de l'outil de livraison", () => {
  it("SC-09b — le fichier écrit ne porte aucune valeur de clé posée, ni fragment, et ne touche pas au code de secours", async () => {
    const { resultat, ecritures, lancees } = await jouer();
    expect(resultat.code).toBe(0);
    expect(ecritures).toHaveLength(1);
    expect(ecritures[0].chemin).toMatch(/\.md$/);
    expect(ecritures[0].chemin).toContain(JOUR);
    const texte = ecritures[0].contenu;
    for (const valeur of Object.values(VALEURS_CONNUES)) {
      for (let debut = 0; debut + 6 <= valeur.length; debut += 1) {
        expect(texte).not.toContain(valeur.slice(debut, debut + 6));
      }
    }
    expect(ligneDe(texte, "CLE_ORPHELINE")).toMatch(/inconnu du produit/);
    expect(ligneDe(texte, "JETON_DEPOT")).toMatch(/posé/);
    expect(ligneDe(texte, AUTRE)).toMatch(/à retirer/);
    for (const { args } of lancees) {
      expect(args.join(" ")).not.toMatch(/secours|secret (get|put|delete)|d1 (execute|create)/);
    }
  });

  it("SC-09f — le geste inventaire porte les membres du compte relevés et désigne à retirer un membre qui n'est pas le client", async () => {
    const { resultat, ecritures } = await jouer();
    expect(resultat.code).toBe(0);
    const texte = ecritures[0].contenu;
    expect(ligneDe(texte, MEMBRE_TIERS)).toMatch(/membre du compte.*à retirer/);
    expect(ligneDe(texte, ADRESSE_DU_CLIENT)).toMatch(/membre du compte.*le client/);
    expect(ligneDe(texte, `| ${CLIENT} |`)).toMatch(/collaborateur du dépôt.*le client/);
  });

  it.each<[string, Lecture, RegExp]>([
    ["wrangler secret list", "secrets", /secrets posés/],
    ["wrangler d1 list", "bases", /bases/],
    ["le relevé des membres", "membres", /membres du compte/],
    ["gh api collaborators", "collaborateurs", /collaborateurs du dépôt/],
  ])("SC-09f — une lecture de la plateforme qui échoue (%s) : aucun inventaire écrit", async (_nom, lecture, motif) => {
    const { resultat, ecritures, erreurs } = await jouer({ surcharge: { [lecture]: { code: 1, stdout: "" } } });
    expect(resultat.code).toBe(1);
    expect(ecritures).toHaveLength(0);
    expect(erreurs.join("\n")).toMatch(motif);
  });

  it.each<[string, Lecture, string]>([
    ["une sortie qui n'est pas du JSON", "secrets", "Erreur : connexion refusée"],
    [
      "une réponse d'erreur de la plateforme rendue avec un code 0",
      "membres",
      JSON.stringify({ success: false, errors: [{ code: 10000 }], result: null }),
    ],
    ["un membre sans adresse", "membres", JSON.stringify({ success: true, result: [{ user: {} }] })],
  ])("SC-09f — %s : la lecture est illisible, aucun inventaire écrit", async (_nom, lecture, stdout) => {
    const { resultat, ecritures, erreurs } = await jouer({ surcharge: { [lecture]: { stdout } } });
    expect(resultat.code).toBe(1);
    expect(ecritures).toHaveLength(0);
    expect(erreurs.length).toBeGreaterThan(0);
  });

  it.each<[string, Record<string, unknown>, RegExp]>([
    ["compteCloudflare", { ...INSTANCE, compteCloudflare: undefined }, /compteCloudflare/],
    ["depotDePublication", { ...INSTANCE, depotDePublication: undefined }, /depotDePublication/],
  ])("SC-09f — un fichier d'instance sans %s : aucune commande lancée, aucun inventaire écrit", async (_champ, instance, motif) => {
    const { resultat, ecritures, erreurs, lancees } = await jouer({ instance });
    expect(resultat.code).toBe(1);
    expect(lancees).toHaveLength(0);
    expect(ecritures).toHaveLength(0);
    expect(erreurs.join("\n")).toMatch(motif);
  });

  it.each(["", "boulangerie-martin", "martin@"])(
    "SC-09f — une adresse du client mal formée (« %s ») : aucune commande lancée, aucun inventaire écrit",
    async (adresse) => {
      const { resultat, ecritures, erreurs, lancees } = await jouer({ adresse });
      expect(resultat.code).toBe(1);
      expect(lancees).toHaveLength(0);
      expect(ecritures).toHaveLength(0);
      expect(erreurs.length).toBeGreaterThan(0);
    },
  );

  it("SC-09f — le geste sans adresse du client, en ligne de commande, rend l'usage et ne lance rien", async () => {
    const { principal } = (await import("../../scripts/livraison.mjs")) as {
      principal: (
        argv: string[],
        acces: Record<string, unknown>,
        sortie: { log: (m: string) => void; error: (m: string) => void },
      ) => Promise<number>;
    };
    const { executer, interroger, lancees } = executeurEnregistre();
    const erreurs: string[] = [];
    const code = await principal(
      ["inventaire", "/depot"],
      { lire: () => Promise.resolve(JSON.stringify(INSTANCE)), executer, interroger, ecrire: () => Promise.resolve() },
      { log: () => undefined, error: (m: string) => erreurs.push(m) },
    );
    expect(code).toBe(2);
    expect(lancees).toHaveLength(0);
    expect(erreurs.join("\n")).toMatch(/inventaire <dépôt> <adresse du client>/);
  });
});

describe("le geste inventaire — une commande introuvable", () => {
  it.each<[string, Lecture]>([
    ["wrangler", "secrets"],
    ["wrangler", "bases"],
    ["gh", "collaborateurs"],
  ])(
    "SC-01b — %s introuvable (lecture %s) : le geste nomme la commande et n'accuse pas la connexion",
    async (commande, lecture) => {
      const { resultat, erreurs } = await jouer({
        surcharge: { [lecture]: { code: 1, stdout: "", stderr: `spawn ${commande} ENOENT`, introuvable: true } },
      });
      expect(resultat.code).toBe(1);
      const dit = erreurs.join("\n");
      expect(dit).toContain(`« ${commande} »`);
      expect(dit).toMatch(/introuvable/);
      expect(dit).not.toMatch(/accès au compte|connexion/);
    },
  );

  it("SC-01b — wrangler introuvable : le message invite à jouer npm ci dans le clone du produit", async () => {
    const { erreurs } = await jouer({
      surcharge: { secrets: { code: 1, stdout: "", stderr: "spawn wrangler ENOENT", introuvable: true } },
    });
    expect(erreurs.join("\n")).toMatch(/npm ci/);
  });

  it("SC-01b — une commande présente qui échoue garde le message de lecture échouée, sans prétendre qu'elle est introuvable", async () => {
    const { resultat, erreurs } = await jouer({ surcharge: { collaborateurs: { code: 1, stdout: "" } } });
    expect(resultat.code).toBe(1);
    expect(erreurs.join("\n")).toMatch(/collaborateurs du dépôt/);
    expect(erreurs.join("\n")).not.toMatch(/introuvable/);
  });

  it.each<[string, Lecture]>([
    ["wrangler", "secrets"],
    ["gh", "collaborateurs"],
  ])("SC-01c — %s introuvable : aucun inventaire écrit", async (commande, lecture) => {
    const { resultat, ecritures } = await jouer({
      surcharge: { [lecture]: { code: 1, stdout: "", stderr: `spawn ${commande} ENOENT`, introuvable: true } },
    });
    expect(resultat.code).toBe(1);
    expect(ecritures).toHaveLength(0);
  });
});

describe("le geste inventaire, une commande introuvable : ce qui n'a pas été écrit est dit une seule fois", () => {
  it.each<[string, Lecture, string]>([
    ["wrangler", "secrets", "jouer `npm ci` dans le clone du produit"],
    ["wrangler", "bases", "jouer `npm ci` dans le clone du produit"],
    ["gh", "collaborateurs", "l'installer"],
  ])(
    "SC-01a — inventaire, %s introuvable (lecture %s) : la commande, puis la seule phrase sur l'inventaire",
    async (commande, lecture, invitation) => {
      const { erreurs } = await jouer({
        surcharge: { [lecture]: { code: 1, stdout: "", stderr: `spawn ${commande} ENOENT`, introuvable: true } },
      });

      expect(erreurs).toEqual([
        `La commande « ${commande} » est introuvable sur ce poste ; ${invitation}, puis relancer. L'inventaire n'a pas été écrit.`,
      ]);
    },
  );
});

describe("le geste inventaire — l'emplacement désigné par --sortie (change 021, ticket 02)", () => {
  const HORS_DEPOT = "/hors-de-tout-depot/livraison";
  const DANS_LE_CLONE = "/depot/sous-dossier";
  const AUTRE_DEPOT = "/ailleurs/produit/docs";
  const LECTURES_PLATEFORME = ["wrangler", "gh", "interroger"];

  /** Réponse de git à « ce dossier est-il dans un arbre versionné ? » */
  type ReponseGit = Partial<Reponse>;
  const DANS_UN_DEPOT: ReponseGit = { code: 0, stdout: "true\n" };
  const HORS_D_UN_DEPOT: ReponseGit = {
    code: 128,
    stdout: "",
    stderr: "fatal: not a git repository (or any of the parent directories): .git",
  };
  const INEXISTANT: ReponseGit = {
    code: 128,
    stdout: "",
    stderr: "fatal: cannot change to '/inexistant': No such file or directory",
  };

  async function jouerEnLigneDeCommande(argv: string[], git: ReponseGit) {
    const { principal } = (await import("../../scripts/livraison.mjs")) as {
      principal: (
        argv: string[],
        acces: Record<string, unknown>,
        sortie: { log: (m: string) => void; error: (m: string) => void },
      ) => Promise<number>;
    };
    const { executer: executerPlateforme, interroger, lancees } = executeurEnregistre();
    const executer = (commande: string, args: string[]): Promise<Reponse> => {
      if (commande === "git") {
        lancees.push({ commande, args });
        return Promise.resolve({ code: 0, stdout: "", stderr: "", ...git });
      }
      return executerPlateforme(commande, args);
    };
    const ecritures: { chemin: string; contenu: string }[] = [];
    const erreurs: string[] = [];
    const code = await avecCleFactice(() =>
      principal(
        argv,
        {
          lire: () => Promise.resolve(JSON.stringify(INSTANCE)),
          executer,
          interroger,
          ecrire: (chemin: string, contenu: string) => {
            ecritures.push({ chemin, contenu });
            return Promise.resolve();
          },
          maintenant: () => new Date("2026-11-24T10:00:00Z"),
        },
        { log: () => undefined, error: (m: string) => erreurs.push(m) },
      ),
    );
    const plateforme = lancees.filter((c) => LECTURES_PLATEFORME.includes(c.commande));
    return { code, ecritures, erreurs, lancees, plateforme };
  }

  const appel = (dossier: string) => ["inventaire", "/depot", ADRESSE_DU_CLIENT, "--sortie", dossier];

  it("SC-02a — un emplacement hors de tout dépôt reçoit le fichier daté, et rien n'est écrit dans le clone du client", async () => {
    const { code, ecritures } = await jouerEnLigneDeCommande(appel(HORS_DEPOT), HORS_D_UN_DEPOT);
    expect(code).toBe(0);
    expect(ecritures).toHaveLength(1);
    expect(ecritures[0].chemin.startsWith(`${HORS_DEPOT}/`)).toBe(true);
    expect(ecritures[0].chemin).toContain(JOUR);
    expect(ecritures[0].chemin).toMatch(/\.md$/);
    for (const { chemin } of ecritures) {
      expect(chemin.startsWith("/depot/")).toBe(false);
    }
  });

  it("SC-02b — un emplacement dans le clone du client est refusé en le disant : rien d'écrit, aucune lecture vers la plateforme", async () => {
    const { code, ecritures, erreurs, plateforme } = await jouerEnLigneDeCommande(appel(DANS_LE_CLONE), DANS_UN_DEPOT);
    expect(code).not.toBe(0);
    expect(ecritures).toHaveLength(0);
    expect(plateforme).toHaveLength(0);
    expect(erreurs.join("\n")).toContain(DANS_LE_CLONE);
    expect(erreurs.join("\n")).toMatch(/dépôt/);
  });

  it("SC-02b — la question posée à git désigne le dossier comme argument distinct", async () => {
    const { lancees } = await jouerEnLigneDeCommande(appel(DANS_LE_CLONE), DANS_UN_DEPOT);
    const question = lancees.find((c) => c.commande === "git");
    expect(question).toBeDefined();
    expect(question?.args).toEqual(["-C", DANS_LE_CLONE, "rev-parse", "--is-inside-work-tree"]);
  });

  it("SC-02c — un emplacement dans un autre dépôt versionné est refusé en le disant, aucun inventaire écrit", async () => {
    const { code, ecritures, erreurs, plateforme } = await jouerEnLigneDeCommande(appel(AUTRE_DEPOT), DANS_UN_DEPOT);
    expect(code).not.toBe(0);
    expect(ecritures).toHaveLength(0);
    expect(plateforme).toHaveLength(0);
    expect(erreurs.join("\n")).toContain(AUTRE_DEPOT);
    expect(erreurs.join("\n")).toMatch(/dépôt/);
  });

  const REPONSES_INDECISES: [string, ReponseGit, RegExp][] = [
    ["git est introuvable", { code: 1, stdout: "", stderr: "spawn git ENOENT", introuvable: true }, /« git » est introuvable/],
    [
      "git refuse un dépôt au propriétaire douteux",
      { code: 128, stdout: "", stderr: "fatal: detected dubious ownership in repository at '/x'" },
      /dubious ownership/,
    ],
    ["git n'a pas le droit de lire le dossier", { code: 128, stdout: "", stderr: "fatal: Permission denied" }, /Permission denied/],
    ["git répond sans dire où est le dossier", { code: 0, stdout: "", stderr: "" }, /git/],
  ];

  for (const [cas, reponse, attendu] of REPONSES_INDECISES) {
    it(`SC-02c — ${cas} : l'emplacement n'est pas tenu pour hors dépôt, rien d'écrit, aucune lecture vers la plateforme`, async () => {
      const { code, ecritures, erreurs, plateforme } = await jouerEnLigneDeCommande(appel(HORS_DEPOT), reponse);
      expect(code).toBe(1);
      expect(ecritures).toHaveLength(0);
      expect(plateforme).toHaveLength(0);
      expect(erreurs.join("\n")).toMatch(attendu);
    });
  }

  it("SC-01a — inventaire, git introuvable à la question sur l'emplacement : la commande, puis la seule phrase sur l'inventaire", async () => {
    const { erreurs } = await jouerEnLigneDeCommande(appel(HORS_DEPOT), {
      code: 1,
      stderr: "spawn git ENOENT",
      introuvable: true,
    });

    expect(erreurs).toEqual([
      "La commande « git » est introuvable sur ce poste ; l'installer, puis relancer. L'inventaire n'a pas été écrit.",
    ]);
  });

  it("SC-02c — un emplacement inexistant est refusé en le disant, rien d'écrit", async () => {
    const { code, ecritures, erreurs, plateforme } = await jouerEnLigneDeCommande(appel("/inexistant"), INEXISTANT);
    expect(code).not.toBe(0);
    expect(ecritures).toHaveLength(0);
    expect(plateforme).toHaveLength(0);
    expect(erreurs.join("\n")).toContain("/inexistant");
  });

  it.each(["-dossier", "a;touch pirate", "$(id)"])(
    "SC-02c — un nom d'emplacement singulier (« %s ») n'est jamais interprété : seule la question à git part",
    async (dossier) => {
      const { lancees, plateforme } = await jouerEnLigneDeCommande(appel(dossier), DANS_UN_DEPOT);
      expect(plateforme).toHaveLength(0);
      expect(lancees).toHaveLength(1);
      expect(lancees[0].commande).toBe("git");
      expect(lancees[0].args).toContain(dossier);
    },
  );

  it.each<[string, string[]]>([
    ["--sortie absent", ["inventaire", "/depot", ADRESSE_DU_CLIENT]],
    ["--sortie sans valeur", ["inventaire", "/depot", ADRESSE_DU_CLIENT, "--sortie"]],
    ["--sortie suivi d'une autre option", ["inventaire", "/depot", ADRESSE_DU_CLIENT, "--sortie", "--autre"]],
  ])("SC-02d — %s : code d'usage 2 avec la forme de l'appel, rien d'écrit ni lancé", async (_nom, argv) => {
    const { code, ecritures, erreurs, lancees } = await jouerEnLigneDeCommande(argv, HORS_D_UN_DEPOT);
    expect(code).toBe(2);
    expect(ecritures).toHaveLength(0);
    expect(lancees).toHaveLength(0);
    expect(erreurs.join("\n")).toContain("inventaire <dépôt> <adresse du client> --sortie <dossier>");
  });
});

describe("le geste inventaire — la clé d'accès de l'intégrateur (change 021, ticket 03)", () => {
  const CLE = "cle_Qw93ZxCvBn55MkLpOi";
  type Environnement = Record<string, string | undefined>;
  interface Lancee extends CommandeLancee {
    env: Environnement;
  }

  /** Joue le geste avec la clé fournie (ou non) dans l'environnement du poste, et rend ce qui a été lancé. */
  async function jouerAvecLaCle(cle: string | undefined, membres: Partial<Reponse> = {}) {
    const { inventaire } = (await import("../../scripts/livraison.mjs")) as { inventaire: Geste };
    const memoire = globalThis.process.env.CLOUDFLARE_API_TOKEN;
    if (cle === undefined) delete globalThis.process.env.CLOUDFLARE_API_TOKEN;
    else globalThis.process.env.CLOUDFLARE_API_TOKEN = cle;
    const lancees: Lancee[] = [];
    const interrogees: string[] = [];
    const ecritures: { chemin: string; contenu: string }[] = [];
    const erreurs: string[] = [];
    try {
      const resultat = await inventaire(
        "/depot",
        ADRESSE_DU_CLIENT,
        {
          lire: () => Promise.resolve(JSON.stringify(INSTANCE)),
          executer: (commande: string, args: string[], env: Environnement) => {
            lancees.push({ commande, args, env });
            const lecture = lectureDe(commande, args);
            return Promise.resolve({ code: 0, stdout: REPONSES[lecture], stderr: "" });
          },
          interroger: (chemin: string) => {
            interrogees.push(chemin);
            if (chemin.endsWith("/schedules")) return Promise.resolve({ code: 0, stdout: HORAIRES_EN_SERVICE, stderr: "" });
            return Promise.resolve({ code: 0, stdout: REPONSES.membres, stderr: "", ...membres });
          },
          ecrire: (chemin: string, contenu: string) => {
            ecritures.push({ chemin, contenu });
            return Promise.resolve();
          },
          maintenant: () => new Date("2026-11-24T10:00:00Z"),
        },
        { log: () => undefined, error: (m: string) => erreurs.push(m) },
      );
      return { resultat, lancees, interrogees, ecritures, erreurs };
    } finally {
      if (memoire === undefined) delete globalThis.process.env.CLOUDFLARE_API_TOKEN;
      else globalThis.process.env.CLOUDFLARE_API_TOKEN = memoire;
    }
  }

  it("SC-03a — wrangler et gh partent sans la clé dans leur environnement, et aucune commande ne la porte en argument", async () => {
    const composer = await composition();
    const { resultat, lancees } = await jouerAvecLaCle(CLE);
    expect(resultat.code).toBe(0);
    const plateforme = lancees.filter((c) => c.commande === "wrangler" || c.commande === "gh");
    expect(plateforme.length).toBeGreaterThanOrEqual(3);
    for (const c of plateforme) {
      // Dérogation (change 022, ticket 01) : l'environnement jugé est celui que la commande reçoit, une fois composé.
      const recu = composer({ CLOUDFLARE_API_TOKEN: CLE, PATH: "/usr/bin" }, c.env);
      expect("CLOUDFLARE_API_TOKEN" in recu, `${c.commande} ${c.args.join(" ")}`).toBe(false);
      expect(Object.values(recu)).not.toContain(CLE);
      expect(Object.values(c.env)).not.toContain(CLE);
    }
    for (const c of lancees) expect(c.args.join(" ")).not.toContain(CLE);
  });

  it("SC-03a — la lecture des membres passe par l'accès interroger, sans la clé dans le chemin, et curl n'est plus lancé", async () => {
    const { resultat, lancees, interrogees } = await jouerAvecLaCle(CLE);
    expect(resultat.code).toBe(0);
    const membres = interrogees.filter((c) => c.includes("/members"));
    expect(membres).toHaveLength(1);
    expect(membres[0]).toContain(`/accounts/${INSTANCE.compteCloudflare}/members`);
    for (const c of interrogees) expect(c).not.toContain(CLE);
    expect(lancees.map((c) => c.commande)).not.toContain("sh");
    expect(lancees.map((c) => c.commande)).not.toContain("curl");
  });

  it("SC-03a — les membres relevés par interroger entrent dans l'inventaire écrit", async () => {
    const { ecritures } = await jouerAvecLaCle(CLE);
    expect(ecritures).toHaveLength(1);
    expect(ecritures[0].contenu).toContain(MEMBRE_TIERS);
    expect(ecritures[0].contenu).not.toContain(CLE);
  });

  it("SC-03a — clé absente : l'inventaire échoue en le disant, avant toute lecture, sans rien écrire", async () => {
    const { resultat, lancees, interrogees, ecritures, erreurs } = await jouerAvecLaCle(undefined);
    expect(resultat.code).toBe(1);
    expect(lancees).toHaveLength(0);
    expect(interrogees).toHaveLength(0);
    expect(ecritures).toHaveLength(0);
    expect(erreurs.join("\n")).toMatch(/CLOUDFLARE_API_TOKEN/);
  });

  it("SC-03a — membres en échec : aucun inventaire écrit, et le message ne reprend pas la clé", async () => {
    const { resultat, ecritures, erreurs } = await jouerAvecLaCle(CLE, { code: 1, stdout: "", stderr: `401 ${CLE}` });
    expect(resultat.code).toBe(1);
    expect(ecritures).toHaveLength(0);
    expect(erreurs.join("\n")).toMatch(/membres du compte/);
    expect(erreurs.join("\n")).not.toContain(CLE);
  });
});

type Composer = (poste: Record<string, string | undefined>, env: Record<string, string | undefined>) => Record<string, string>;

/** La composition de l'environnement d'une commande, exportée par l'outil (change 022, ticket 01). */
async function composition(): Promise<Composer> {
  const module = (await import("../../scripts/livraison.mjs")) as unknown as { environnementDeLaCommande?: Composer };
  expect(module.environnementDeLaCommande, "l'outil doit exporter environnementDeLaCommande").toBeTypeOf("function");
  if (module.environnementDeLaCommande === undefined) throw new Error("environnementDeLaCommande absent");
  return module.environnementDeLaCommande;
}

describe("l'inventaire, la clé d'accès fournie — aucune commande ne la reçoit (change 022, ticket 01)", () => {
  const CLE = CLE_FACTICE;
  type Environnement = Record<string, string | undefined>;
  const POSTE: Environnement = { PATH: "/usr/bin", CLOUDFLARE_API_TOKEN: CLE };

  /** Joue le geste de bout en bout avec la clé sur le poste, et relève ce que chaque commande a reçu en paramètre. */
  async function jouerEnLigneDeCommandeAvecLaCle() {
    const { principal } = (await import("../../scripts/livraison.mjs")) as {
      principal: (
        argv: string[],
        acces: Record<string, unknown>,
        sortie: { log: (m: string) => void; error: (m: string) => void },
      ) => Promise<number>;
    };
    const lancees: (CommandeLancee & { env: Environnement })[] = [];
    const interrogees: string[] = [];
    const ecritures: { chemin: string; contenu: string }[] = [];
    const code = await avecCleFactice(() =>
      principal(
        ["inventaire", "/depot", ADRESSE_DU_CLIENT, "--sortie", "/hors-depot"],
        {
          lire: () => Promise.resolve(JSON.stringify(INSTANCE)),
          executer: (commande: string, args: string[], env: Environnement) => {
            lancees.push({ commande, args, env });
            if (commande === "git") {
              return Promise.resolve({
                code: 128,
                stdout: "",
                stderr: "fatal: not a git repository (or any of the parent directories): .git",
              });
            }
            return Promise.resolve({ code: 0, stdout: REPONSES[lectureDe(commande, args)], stderr: "" });
          },
          interroger: (chemin: string) => {
            interrogees.push(chemin);
            if (chemin.endsWith("/schedules")) return Promise.resolve({ code: 0, stdout: HORAIRES_EN_SERVICE, stderr: "" });
            return Promise.resolve({ code: 0, stdout: REPONSES.membres, stderr: "" });
          },
          ecrire: (chemin: string, contenu: string) => {
            ecritures.push({ chemin, contenu });
            return Promise.resolve();
          },
          maintenant: () => new Date("2026-11-24T10:00:00Z"),
        },
        { log: () => undefined, error: () => undefined },
      ),
    );
    return { code, lancees, interrogees, ecritures };
  }

  it("SC-01c — aucune commande lancée, la question posée à git sur l'emplacement comprise, ne reçoit la clé", async () => {
    const composer = await composition();
    const { code, lancees } = await jouerEnLigneDeCommandeAvecLaCle();

    expect(code).toBe(0);
    expect(lancees.map((c) => c.commande)).toEqual(expect.arrayContaining(["git", "wrangler", "gh"]));
    for (const c of lancees) {
      const recu = composer(POSTE, c.env);
      expect("CLOUDFLARE_API_TOKEN" in recu, `${c.commande} ${c.args.join(" ")}`).toBe(false);
      expect(Object.values(recu)).not.toContain(CLE);
      expect(c.args.join(" ")).not.toContain(CLE);
    }
  });

  it("SC-01c — l'inventaire porte les membres du compte et l'horaire du déclencheur, lus sans commande", async () => {
    const { code, lancees, interrogees, ecritures } = await jouerEnLigneDeCommandeAvecLaCle();

    expect(code).toBe(0);
    expect(interrogees.some((c) => c.endsWith("/members"))).toBe(true);
    expect(interrogees.some((c) => c.endsWith("/schedules"))).toBe(true);
    expect(lancees.map((c) => c.commande)).not.toContain("curl");
    expect(ecritures).toHaveLength(1);
    expect(ecritures[0].contenu).toContain(MEMBRE_TIERS);
    expect(ecritures[0].contenu).toContain("17 4 * * 1");
    expect(ecritures[0].contenu).not.toContain(CLE);
  });
});

/** La vraie lecture HTTP de l'outil (finding coverage-F-1 de la review du ticket 03) : seul `fetch` est doublé. */
describe("la lecture des membres par l'outil — la clé part dans l'en-tête (change 021, ticket 03)", () => {
  type Interroger = (chemin: string) => Promise<{ code: number; stdout: string; stderr: string }>;

  async function interrogerAvec(reponse: () => Promise<Response>) {
    const { interroger } = (await import("../../scripts/livraison.mjs")) as { interroger: Interroger };
    const appels: { adresse: string; autorisation: string | null }[] = [];
    const espion = vi.spyOn(globalThis, "fetch").mockImplementation((adresse, options) => {
      appels.push({
        adresse: new Request(adresse).url,
        autorisation: new Headers(options?.headers).get("Authorization"),
      });
      return reponse();
    });
    try {
      const retour = await avecCleFactice(() => interroger("/accounts/compte_factice/members"));
      return { retour, appels };
    } finally {
      espion.mockRestore();
    }
  }

  it("SC-03a — la lecture des membres reçoit la clé dans l'en-tête Authorization", async () => {
    const { retour, appels } = await interrogerAvec(() =>
      Promise.resolve(new Response('{"result":[]}', { status: 200 })),
    );
    expect(appels).toEqual([
      {
        adresse: "https://api.cloudflare.com/client/v4/accounts/compte_factice/members",
        autorisation: `Bearer ${CLE_FACTICE}`,
      },
    ]);
    expect(retour).toEqual({ code: 0, stdout: '{"result":[]}', stderr: "" });
  });

  it("SC-03a — un refus de la plateforme rend un échec qui nomme le code HTTP sans reprendre la clé", async () => {
    const { retour } = await interrogerAvec(() => Promise.resolve(new Response("refus", { status: 401 })));
    expect(retour.code).toBe(1);
    expect(retour.stderr).toContain("HTTP 401");
    expect(retour.stderr).not.toContain(CLE_FACTICE);
  });

  it("SC-03a — une lecture qui n'aboutit pas rend un échec sans détail", async () => {
    const { retour } = await interrogerAvec(() => Promise.reject(new Error("réseau")));
    expect(retour).toEqual({ code: 1, stdout: "", stderr: "lecture impossible" });
  });
});

describe("le geste inventaire — l'horaire du déclencheur en service (change 021, ticket 04)", () => {
  const CHEMIN_DES_HORAIRES = `/accounts/${INSTANCE.compteCloudflare}/workers/scripts/colibri-cms/schedules`;

  function horaires(...crons: string[]): string {
    return JSON.stringify({ success: true, result: { schedules: crons.map((cron) => ({ cron })) } });
  }

  /** Joue le geste ; `lecture` est la réponse rendue à la lecture des horaires, les autres lectures sont enregistrées. */
  async function jouerAvecHoraires(lecture: Partial<Reponse>) {
    const { inventaire } = (await import("../../scripts/livraison.mjs")) as { inventaire: Geste };
    const { executer, interroger: interrogerMembres } = executeurEnregistre();
    const interrogees: string[] = [];
    const ecritures: { chemin: string; contenu: string }[] = [];
    const erreurs: string[] = [];
    const resultat = await avecCleFactice(() =>
      inventaire(
        "/depot",
        ADRESSE_DU_CLIENT,
        {
          lire: () => Promise.resolve(JSON.stringify(INSTANCE)),
          executer,
          interroger: (chemin: string) => {
            interrogees.push(chemin);
            if (chemin.endsWith("/schedules")) {
              return Promise.resolve({ code: 0, stdout: "", stderr: "", ...lecture });
            }
            return interrogerMembres(chemin);
          },
          ecrire: (chemin: string, contenu: string) => {
            ecritures.push({ chemin, contenu });
            return Promise.resolve();
          },
          maintenant: () => new Date("2026-11-24T10:00:00Z"),
        },
        { log: () => undefined, error: (m: string) => erreurs.push(m) },
      ),
    );
    return { resultat, interrogees, ecritures, erreurs };
  }

  it("SC-04a — l'horaire du déclencheur en service, tel que rendu pour le compte du fichier d'instance, entre dans l'inventaire", async () => {
    const { resultat, interrogees, ecritures } = await jouerAvecHoraires({ stdout: horaires("17 4 * * 1") });
    expect(resultat.code).toBe(0);
    expect(interrogees).toContain(CHEMIN_DES_HORAIRES);
    expect(ecritures).toHaveLength(1);
    const ligne = ligneDe(ecritures[0].contenu, "Déclencheur");
    expect(ligne).toContain("17 4 * * 1");
    expect(ligne).not.toMatch(/non relevé/);
  });

  it("SC-04a — plusieurs horaires en service sont tous écrits tels que rendus", async () => {
    const { ecritures } = await jouerAvecHoraires({ stdout: horaires("17 4 * * 1", "0 6 * * 3") });
    const ligne = ligneDe(ecritures[0].contenu, "Déclencheur");
    expect(ligne).toContain("17 4 * * 1");
    expect(ligne).toContain("0 6 * * 3");
  });

  it("SC-04b — aucun déclencheur en service : l'inventaire le dit, sans « non relevé »", async () => {
    const { resultat, ecritures } = await jouerAvecHoraires({ stdout: horaires() });
    expect(resultat.code).toBe(0);
    const ligne = ligneDe(ecritures[0].contenu, "Déclencheur");
    expect(ligne).toMatch(/aucun déclencheur n'est en service/);
    expect(ligne).not.toMatch(/non relevé/);
  });

  const ECHECS: [string, Partial<Reponse>][] = [
    ["la lecture échoue (code non nul)", { code: 1, stdout: "", stderr: "HTTP 403" }],
    ["la réponse n'est pas du JSON", { stdout: "<html>pas du JSON</html>" }],
    ["success vaut false", { stdout: JSON.stringify({ success: false, result: { schedules: [] } }) }],
    ["result n'a pas de schedules", { stdout: JSON.stringify({ success: true, result: {} }) }],
    [
      "un horaire n'a pas de cron",
      { stdout: JSON.stringify({ success: true, result: { schedules: [{ created_on: "2026-01-01" }] } }) },
    ],
    ["un horaire a un cron vide", { stdout: JSON.stringify({ success: true, result: { schedules: [{ cron: "" }] } }) }],
  ];

  for (const [cas, lecture] of ECHECS) {
    it(`SC-04c — ${cas} : le geste échoue en nommant la lecture et n'écrit aucun inventaire`, async () => {
      const { resultat, ecritures, erreurs } = await jouerAvecHoraires(lecture);
      expect(resultat.code).toBe(1);
      expect(ecritures).toHaveLength(0);
      expect(erreurs.join("\n")).toMatch(/déclencheur/i);
      expect(erreurs.join("\n")).toMatch(/n'a pas été écrit/);
    });
  }
});
