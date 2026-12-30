/**
 * Issue #472 — caractérisation du geste `inventaire` avant de le découper : chaque forme de réponse que la
 * plateforme peut rendre, l'ordre des lectures, et le message exact de chaque arrêt. Oracle : le fichier
 * écrit, ou le refus dit. Aucune commande n'est lancée : tout est doublé.
 */
import { describe, it, expect } from "vitest";

interface Reponse {
  code: number;
  stdout: string;
  stderr: string;
  introuvable?: boolean;
}
type Lecture = "secrets" | "bases" | "membres" | "horaires" | "collaborateurs";
interface Sortie {
  log: (m: string) => void;
  error: (m: string) => void;
}
type Inventaire = (
  depot: string,
  adresse: string | undefined,
  acces: Record<string, unknown>,
  sortie?: Sortie,
  dossier?: string,
) => Promise<{ code: number; chemin?: string }>;

const CLIENT = "martin@boulangerie-martin.example";
const INSTANCE = {
  domain: "boulangerie-martin.fr",
  senderAddress: "code@envoi.boulangerie-martin.fr",
  depotDePublication: "boulangerie-martin/site",
  compteCloudflare: "fedcba9876543210fedcba9876543210",
};
const REPONSES: Record<Lecture, string> = {
  secrets: '[{"name":"JETON_DEPOT"}]',
  bases: '[{"name":"colibri"}]',
  membres: JSON.stringify({ success: true, result: [{ user: { email: CLIENT } }] }),
  horaires: '{"success":true,"result":{"schedules":[{"cron":"17 4 * * 1"}]}}',
  collaborateurs: '[{"login":"boulangerie-martin"}]',
};

function lectureDe(ligne: string): Lecture {
  if (ligne.startsWith("gh ")) return "collaborateurs";
  if (ligne.endsWith("/members")) return "membres";
  if (ligne.endsWith("/schedules")) return "horaires";
  return ligne.includes("secret") ? "secrets" : "bases";
}

interface Reglages {
  reponses?: Partial<Record<Lecture, Partial<Reponse>>>;
  adresse?: string;
  cle?: string;
  acces?: Record<string, unknown>;
  dossier?: string;
}

/** Joue le geste sur une plateforme en ordre, à la `surcharge` près ; relève les lectures, les écrits et ce qui est dit. */
async function jouer({ reponses = {}, adresse = CLIENT, cle = "cle_factice", acces = {}, dossier }: Reglages = {}) {
  const { inventaire } = (await import("../../scripts/livraison.mjs")) as unknown as { inventaire: Inventaire };
  const lues: string[] = [];
  const ecrits: Record<string, string> = {};
  const dit: string[] = [];
  const erreurs: string[] = [];
  const repondre = (ligne: string): Promise<Reponse> => {
    lues.push(ligne);
    const lecture = lectureDe(ligne);
    return Promise.resolve({ code: 0, stdout: REPONSES[lecture], stderr: "", ...reponses[lecture] });
  };
  const memoire = globalThis.process.env.CLOUDFLARE_API_TOKEN;
  globalThis.process.env.CLOUDFLARE_API_TOKEN = cle;
  try {
    const issue = await inventaire(
      "/depot",
      adresse,
      {
        lire: () => JSON.stringify(INSTANCE),
        executer: (commande: string, args: string[], env: Record<string, string>) =>
          repondre([commande, ...args, ...Object.entries(env).map(([nom, valeur]) => `${nom}=${valeur}`)].join(" ")),
        interroger: (chemin: string) => repondre(`interroger ${chemin}`),
        ecrire: (chemin: string, texte: string) => {
          ecrits[chemin] = texte;
        },
        maintenant: () => new Date("2026-11-24T23:59:59Z"),
        ...acces,
      },
      { log: (m) => dit.push(m), error: (m) => erreurs.push(m) },
      dossier,
    );
    return { issue, lues, ecrits, dit, erreurs };
  } finally {
    if (memoire === undefined) delete globalThis.process.env.CLOUDFLARE_API_TOKEN;
    else globalThis.process.env.CLOUDFLARE_API_TOKEN = memoire;
  }
}

const lever = (valeur: unknown) => () => {
  throw valeur;
};
const illisible = (nom: string) =>
  `La lecture « ${nom} » a échoué ou est illisible ; vérifier la connexion ou la clé d'accès. L'inventaire n'a pas été écrit.`;
const refus = (message: string) => ({ issue: { code: 1 }, ecrits: {}, dit: [], erreurs: [message] });

const CHEMIN = "/rangement/inventaire-2026-11-24.md";
async function inventaireEcrit(reponses: Reglages["reponses"]): Promise<string> {
  const { ecrits, erreurs } = await jouer({ reponses, dossier: "/rangement" });
  expect(erreurs).toEqual([]);
  expect(Object.keys(ecrits)).toEqual([CHEMIN]);
  return ecrits[CHEMIN];
}

const NOMS: Record<Exclude<Lecture, "horaires">, string> = {
  secrets: "secrets posés",
  bases: "bases",
  membres: "membres du compte",
  collaborateurs: "collaborateurs du dépôt",
};
const LISTES = Object.entries(NOMS) as [Exclude<Lecture, "horaires">, string][];

describe("inventaire — les lectures de la plateforme", () => {
  it("les cinq lectures partent dans l'ordre, sur le compte du fichier d'instance, et le fichier porte ce qu'elles ont rendu", async () => {
    const { issue, lues, ecrits, dit, erreurs } = await jouer({ dossier: "/rangement" });
    const compte = INSTANCE.compteCloudflare;
    expect(lues).toEqual([
      `wrangler secret list --format json CLOUDFLARE_ACCOUNT_ID=${compte}`,
      `wrangler d1 list --json CLOUDFLARE_ACCOUNT_ID=${compte}`,
      `interroger /accounts/${compte}/members`,
      `interroger /accounts/${compte}/workers/scripts/colibri-cms/schedules`,
      "gh api repos/boulangerie-martin/site/collaborators",
    ]);
    expect(issue).toEqual({ code: 0, chemin: CHEMIN });
    expect(dit).toEqual([`Inventaire écrit : ${CHEMIN}`]);
    expect(erreurs).toEqual([]);
    const lignes = ecrits[CHEMIN].split("\n");
    expect(lignes[0]).toBe("# Inventaire de livraison — 2026-11-24");
    expect(lignes.slice(lignes.indexOf("## Valeurs observées"))).toEqual([
      "## Valeurs observées",
      "",
      "| Domaine | boulangerie-martin.fr |",
      "| Déclencheur | 17 4 * * 1 |",
      "| Base rattachée | colibri |",
      "",
      "## Personnes avec accès",
      "",
      `| membre du compte | ${CLIENT} | le client |`,
      "| collaborateur du dépôt | boulangerie-martin | le client |",
      "",
    ]);
    for (const liaison of ["DB", "ASSETS", "EXPEDITEUR_CODE_CONNEXION"]) {
      expect(lignes.find((l) => l.startsWith(`| ${liaison} |`))).toContain("| oui | posé |");
    }
  });

  it("sans la base du produit parmi celles du compte : aucune n'est dite rattachée", async () => {
    expect(await inventaireEcrit({ bases: { stdout: '[{"name":"autre"}]' } })).toContain("| Base rattachée | aucune |");
  });

  it("sans dossier désigné, le fichier va dans le dépôt", async () => {
    const { issue } = await jouer();
    expect(issue).toEqual({ code: 0, chemin: "/depot/inventaire-2026-11-24.md" });
  });
});

describe("inventaire — les noms tirés d'une réponse", () => {
  const membres = (texte: string) =>
    texte
      .split("\n")
      .filter((l) => l.startsWith("| membre du compte |"))
      .map((l) => l.split(" | ")[1]);

  it.each<[string, string, string[]]>([
    ["une liste de textes", '["a","b"]', ["a", "b"]],
    ["une liste vide", "[]", []],
    ["une liste sous « result »", '{"result":[{"login":"a"}]}', ["a"]],
    ["des éléments qui ne sont ni texte ni objet, ignorés", '[null,3,true,{"login":"a"}]', ["a"]],
    ["l'adresse préférée au nom de compte", '[{"login":"a","user":{"email":"e"}}]', ["e"]],
    ["un nom de compte, faute d'adresse", '[{"login":"a","user":{"email":5}}]', ["a"]],
    ["un chemin qui s'arrête sur un texte", '[{"user":"x","login":"a"}]', ["a"]],
    ["un chemin qui s'arrête sur rien", '[{"user":null,"login":"a"}]', ["a"]],
    ["un nom vide, gardé", '[{"login":""}]', [""]],
  ])("%s", async (_cas, stdout, attendus) => {
    expect(membres(await inventaireEcrit({ membres: { stdout } }))).toEqual(attendus);
  });

  const FORMES_REFUSEES: [string, string][] = [
    ["vide", ""],
    ["du texte", "x"],
    ["nul", "null"],
    ["un nombre", "3"],
    ["une chaîne", '"abc"'],
    ["un objet sans liste", '{"success":true,"result":{}}'],
    ["un refus qui porte une liste", '{"success":false,"result":["a"]}'],
    ["un élément sans nom", '[{"autre":"a"}]'],
    ["un nom qui n'est pas un texte", '[{"name":3,"login":3,"user":{"email":3}}]'],
    ["une liste de listes", "[[]]"],
  ];
  it.each(LISTES.flatMap(([lecture, nom]) => FORMES_REFUSEES.map(([cas, stdout]) => [lecture, cas, stdout, nom] as const)))(
    "%s, réponse illisible (%s) : la lecture est nommée, rien n'est écrit",
    async (lecture, _cas, stdout, nom) => {
      expect(await jouer({ reponses: { [lecture]: { stdout } } })).toMatchObject(refus(illisible(nom)));
    },
  );

  it.each([
    ["vide", ""],
    ["nulle", "null"],
    ["une liste", "[]"],
    ["sans succès dit", '{"result":{"schedules":[]}}'],
    ["sans résultat", '{"success":true}'],
    ["un horaire nul", '{"success":true,"result":{"schedules":[null]}}'],
    ["un horaire en texte", '{"success":true,"result":{"schedules":["17 4 * * 1"]}}'],
  ])("horaires, réponse illisible (%s) : la lecture est nommée, rien n'est écrit", async (_cas, stdout) => {
    expect(await jouer({ reponses: { horaires: { stdout } } })).toMatchObject(refus(illisible("déclencheur hebdomadaire")));
  });
});

describe("inventaire — ce qui arrête le geste, dans l'ordre", () => {
  const ABSENTE = { code: 1, stdout: "", introuvable: true };

  it.each<[string, Reglages["reponses"], string]>([
    ["secrets et bases", { secrets: { code: 1 }, bases: { code: 1 } }, illisible("secrets posés")],
    ["bases et membres", { bases: { code: 1 }, membres: { code: 1 } }, illisible("bases")],
    ["membres et collaborateurs", { membres: { code: 1 }, collaborateurs: { code: 1 } }, illisible("membres du compte")],
    ["collaborateurs et horaires", { collaborateurs: { code: 1 }, horaires: { code: 1 } }, illisible("collaborateurs du dépôt")],
    ["horaires seuls", { horaires: { code: 1 } }, illisible("déclencheur hebdomadaire")],
    [
      "une commande absente passe avant une lecture échouée",
      { secrets: { code: 1 }, collaborateurs: ABSENTE },
      "La commande « gh » est introuvable sur ce poste ; l'installer, puis relancer. L'inventaire n'a pas été écrit.",
    ],
    [
      "deux commandes absentes",
      { bases: ABSENTE, collaborateurs: ABSENTE },
      "La commande « wrangler » est introuvable sur ce poste ; jouer `npm ci` dans le clone du produit, puis relancer. L'inventaire n'a pas été écrit.",
    ],
  ])("%s : un seul message, celui de la première cause, après les cinq lectures", async (_cas, reponses, message) => {
    const issue = await jouer({ reponses });
    expect(issue).toMatchObject(refus(message));
    expect(issue.lues).toHaveLength(5);
  });

  it.each<[string, Reglages, string]>([
    ["adresse mal formée", { adresse: "martin@" }, "L'adresse du client n'est pas bien formée ; l'inventaire n'a pas été écrit."],
    [
      "fichier d'instance sans dépôt ni compte",
      { acces: { lire: () => JSON.stringify({ ...INSTANCE, depotDePublication: undefined, compteCloudflare: undefined }) } },
      "instance.json : le champ depotDePublication est manquant.",
    ],
    [
      "fichier d'instance sans compte",
      { acces: { lire: () => JSON.stringify({ ...INSTANCE, compteCloudflare: undefined }) }, cle: "" },
      "instance.json : le champ compteCloudflare est manquant.",
    ],
    ["fichier d'instance illisible", { acces: { lire: () => "{" } }, "instance.json : le fichier est vide ou n'est pas du JSON lisible."],
    ["lecture qui lève autre chose qu'une erreur", { acces: { lire: lever("refus\u0007 du disque\nsuite") } }, "refus? du disque"],
    ["clé vide", { cle: "" }, "La clé d'accès CLOUDFLARE_API_TOKEN n'est pas fournie ; l'inventaire n'a pas été écrit."],
  ])("%s : le message exact, aucune lecture de la plateforme", async (_cas, reglages, message) => {
    const issue = await jouer(reglages);
    expect(issue).toMatchObject(refus(message));
    expect(issue.lues).toEqual([]);
  });

  it("une adresse absente est une adresse mal formée", async () => {
    const { inventaire } = (await import("../../scripts/livraison.mjs")) as unknown as { inventaire: Inventaire };
    const rien = () => undefined;
    expect(await inventaire("/depot", undefined, { lire: rien, executer: rien, ecrire: rien })).toEqual({ code: 1 });
  });

  it.each(["lire", "executer", "ecrire"])("sans « %s » : un défaut d'appel", async (moyen) => {
    await expect(jouer({ acces: { [moyen]: undefined } })).rejects.toThrow(
      new TypeError("accès : « lire », « executer » et « ecrire » requis"),
    );
  });

  it("sans « interroger » : un défaut d'appel, une fois la clé trouvée", async () => {
    await expect(jouer({ acces: { interroger: undefined } })).rejects.toThrow(new TypeError("accès : « interroger » requis"));
    expect((await jouer({ acces: { interroger: undefined }, cle: "" })).erreurs).toHaveLength(1);
  });
});
