/**
 * Ticket 01 (026) — la préparation du dépôt du client jouée étape par étape,
 * avec un lancement de commandes fabriqué et des fichiers en mémoire : aucun
 * git, aucun disque. Les messages attendus sont ceux d'avant le découpage.
 */
import { describe, it, expect } from "vitest";
import {
  preparerLeDepotDuClient,
  type FichiersDuPoste,
  type OptionsDeLaPreparation,
} from "../../src/platform/instance/preparation-du-depot.ts";
import {
  messageDeCommandeIntrouvable,
  type Executeur,
  type SortieDeCommande,
} from "../../src/platform/instance/plateforme-de-livraison.ts";

const CIBLE = "/depot";
const PRODUIT = "/produit";
const VERSION = "v2.0.0";
const INSTANCE = JSON.stringify({ domain: "exemple.fr", senderAddress: "devis@exemple.fr" });

const reussie = (stdout = ""): SortieDeCommande => ({ code: 0, stdout, stderr: "" });
const echouee = (code = 1, stderr = ""): SortieDeCommande => ({ code, stdout: "", stderr });

/** Les dossiers que l'amorce de la branche des images compose dans le dossier temporaire. */
const dossierTemporaire = (prefixe: string) => `/tmp/${prefixe}1`;
const TEMPORAIRE = dossierTemporaire("depot-du-client-");
const ARBRE_DES_IMAGES = `${TEMPORAIRE}/branche-media`;
const OCTETS = `${TEMPORAIRE}/octets`;

/** Un disque en mémoire : les fichiers par chemin ; un dossier existe par son entrée ou par son contenu. */
function disqueEnMemoire(initial: Record<string, string>) {
  const fichiers = new Map(Object.entries(initial));
  const dossiers = new Set<string>();
  const sous = (chemin: string) => [...fichiers.keys()].filter((c) => c === chemin || c.startsWith(`${chemin}/`));
  const acces: FichiersDuPoste = {
    lire: (chemin) => {
      const texte = fichiers.get(chemin);
      if (texte === undefined) throw new Error(`absent : ${chemin}`);
      return texte;
    },
    ecrire: (chemin, texte) => {
      fichiers.set(chemin, texte);
    },
    lister: (dossier) => [
      ...new Set(
        sous(dossier)
          .filter((c) => c !== dossier)
          .map((c) => c.slice(dossier.length + 1).split("/")[0] ?? ""),
      ),
    ],
    existe: (chemin) => dossiers.has(chemin) || sous(chemin).length > 0,
    creerUnDossier: (chemin) => {
      dossiers.add(chemin);
    },
    creerUnDossierTemporaire: dossierTemporaire,
    copier: (source, destination) => {
      for (const c of sous(source)) fichiers.set(`${destination}${c.slice(source.length)}`, fichiers.get(c) ?? "");
    },
    retirer: (chemin) => {
      for (const c of sous(chemin)) fichiers.delete(c);
      dossiers.delete(chemin);
    },
  };
  /** Le contenu du dépôt du client, métadonnées git comprises. */
  const depot = () => Object.fromEntries(sous(CIBLE).map((c) => [c, fichiers.get(c)]));
  return { acces, depot };
}

interface Scenario {
  /** Réponses qui remplacent celles par défaut, par commande git (sans `-C <dossier>`, préfixée « produit: » quand elle vise le produit) ou par script. */
  readonly reponses?: Record<string, SortieDeCommande>;
  readonly options?: Partial<OptionsDeLaPreparation>;
  /** Fichiers que l'extraction de la version dépose dans l'arbre composé. */
  readonly extraits?: Record<string, string>;
  readonly disque?: Record<string, string>;
  /** Remplace des accès au disque pour y faire échouer une écriture. */
  readonly saboter?: (acces: FichiersDuPoste) => FichiersDuPoste;
  /** Réponses qui ne valent qu'à partir du retrait de l'arbre des images : ce que le ménage rend, puis ce qui en reste. */
  readonly auMenage?: Record<string, SortieDeCommande>;
}

const FICHE = (id: string) => JSON.stringify({ id });

/** Un premier remplissage : dépôt sans commit ni origine, images présentes dans le produit. */
const PREMIER_REMPLISSAGE: Record<string, SortieDeCommande> = {
  "rev-parse --verify --quiet refs/heads/media": echouee(),
  "rev-parse --verify --quiet refs/remotes/origin/media": echouee(),
  "rev-parse --verify --quiet HEAD": echouee(),
  "remote get-url origin": echouee(),
  "diff --cached --quiet": echouee(),
  "produit: ls-tree -r --name-only refs/remotes/origin/media -- medias/": reussie("medias/a.png\n"),
};

/** Un dépôt déjà préparé, qui a son origine et sa branche des images. */
const DEJA_PREPARE: Record<string, SortieDeCommande> = {
  "rev-parse --verify --quiet HEAD": reussie(),
  "rev-parse --verify --quiet refs/heads/media": reussie(),
  "remote get-url origin": reussie(),
  "rev-parse HEAD": reussie(`${"a".repeat(40)}\n`),
  "ls-remote --heads origin main": reussie(`${"a".repeat(40)}\trefs/heads/main\n`),
  "show HEAD:instance.json": reussie(INSTANCE),
  "show HEAD:VERSION": reussie(`${VERSION}\n`),
};

/** Joue la préparation ; rend le code, les messages, les commandes et le dépôt avant et après. */
async function jouer({ reponses = {}, options = {}, extraits = {}, disque = {}, saboter = (a) => a, auMenage = {} }: Scenario) {
  const { acces, depot } = disqueEnMemoire({
    [`${CIBLE}/.git/HEAD`]: "ref: refs/heads/main\n",
    [`${CIBLE}/LISEZMOI.md`]: "à moi",
    "/instance.json": INSTANCE,
    ...disque,
  });
  const commandes: string[] = [];
  const table = { ...PREMIER_REMPLISSAGE, ...reponses };
  const executer: Executeur = async (commande, args) => {
    const cle = nomDeLAppel(commande, args);
    commandes.push(cle);
    const duMenage = commandes.includes(`worktree remove --force ${ARBRE_DES_IMAGES}`) ? auMenage[cle] : undefined;
    if (duMenage !== undefined) return duMenage;
    // Une réponse « images: … » ne vaut que pour la commande jouée dans l'arbre de la branche des images.
    const propre = `images: ${cle}`;
    const reponse = table[args[1] === ARBRE_DES_IMAGES && propre in table ? propre : cle] ?? reussie();
    if (cle === "extraire la version" && reponse.code === 0) {
      for (const [nom, texte] of Object.entries(extraits)) acces.ecrire(`${args[5]}/${nom}`, texte);
    }
    return reponse;
  };
  const erreurs: string[] = [];
  const messages: string[] = [];
  const avant = depot();
  const { code } = await preparerLeDepotDuClient(
    CIBLE,
    { version: VERSION, instance: "/instance.json", produit: PRODUIT, ...options },
    { executer, fichiers: saboter(acces) },
    { log: (message) => {
      messages.push(message);
    }, error: (message) => {
      erreurs.push(message);
    } },
  );
  return { code, erreurs, messages, commandes, avant, apres: depot() };
}

/** La clé d'un lancement dans la table des réponses : un script `sh`, la question posée à `tar`, ou une commande git. */
function nomDeLAppel(commande: string, args: string[]): string {
  if (commande === "sh") return nomDuScript(args[1] ?? "", args);
  return commande === "tar" ? `tar ${args.join(" ")}` : nomDeLaCommande(args);
}

function nomDuScript(script: string, args: string[]): string {
  if (script.includes("HEAD content")) return "reprendre le contenu";
  return args[4] === VERSION ? "extraire la version" : "reprendre les images";
}

function nomDeLaCommande(args: string[]): string {
  const commande = args.slice(2).join(" ");
  return args[1] === PRODUIT ? `produit: ${commande}` : commande;
}

/** Les commandes git qui changeraient le dépôt du client. */
const ecritures = (commandes: string[]) => commandes.filter((c) => /^(add|commit|worktree|branch)\b/.test(c));

const INTACT = "le dépôt n'a pas été modifié.";

const REFUS: [string, Scenario, string][] = [
  [
    "fichier d'instance illisible",
    { options: { instance: "/absent.json" } },
    `/absent.json : le fichier d'instance est illisible ; ${INTACT}`,
  ],
  [
    "fichier d'instance que la construction refuse",
    { disque: { "/instance.json": "pas du JSON" } },
    "instance.json : le fichier est vide ou n'est pas du JSON lisible. Le dépôt n'a pas été modifié.",
  ],
  [
    "version introuvable",
    { reponses: { [`produit: rev-parse --verify --quiet ${VERSION}^{commit}`]: echouee() } },
    `La version « ${VERSION} » est introuvable dans le produit ; ${INTACT}`,
  ],
  [
    "cible qui n'est pas un clone",
    { reponses: { "rev-parse --git-dir": echouee() } },
    `${CIBLE} n'est pas un clone git ; ${INTACT}`,
  ],
  [
    "branche des images impossible à chercher",
    {
      reponses: {
        "remote get-url origin": reussie(),
        "ls-remote --exit-code --heads origin media": echouee(128, "réseau coupé\n"),
      },
    },
    `La branche des images n'a pas pu être cherchée sur l'origine : réseau coupé ; ${INTACT}`,
  ],
  [
    "dépôt vide sans fichier désigné",
    { options: { instance: undefined } },
    `Aucun fichier d'instance n'est désigné et le dépôt est vide : désignez le fichier d'instance avec --instance ; ${INTACT}`,
  ],
  [
    "dépôt préparé sans fichier d'instance enregistré",
    { options: { instance: undefined }, reponses: { ...DEJA_PREPARE, "show HEAD:instance.json": echouee() } },
    `Aucun fichier d'instance n'est désigné et le dépôt n'en porte pas : désignez le fichier d'instance avec --instance ; ${INTACT}`,
  ],
  [
    "origine impossible à interroger",
    { reponses: { ...DEJA_PREPARE, "ls-remote --heads origin main": echouee(128, "accès refusé\n") } },
    `Le dépôt du client n'a pas pu être interrogé (accès refusé) : le clone n'est pas tenu pour à jour ; ${INTACT}`,
  ],
  [
    "clone en retard sur l'origine",
    {
      reponses: {
        ...DEJA_PREPARE,
        "ls-remote --heads origin main": reussie(`${"b".repeat(40)}\trefs/heads/main\n`),
        [`merge-base --is-ancestor ${"b".repeat(40)} HEAD`]: echouee(),
      },
    },
    `Le clone n'est pas à jour : il ne porte pas le même dernier enregistrement que le dépôt du client ; ${INTACT}`,
  ],
  [
    "nom de version illisible",
    { reponses: { ...DEJA_PREPARE, "show HEAD:VERSION": reussie("--option\n") } },
    `Le nom de version que le dépôt porte (« --option ») n'a pas la forme d'une étiquette ; ${INTACT}`,
  ],
  [
    "version en place inconnue du produit",
    {
      reponses: {
        ...DEJA_PREPARE,
        "show HEAD:VERSION": reussie("v1.0.0\n"),
        "produit: rev-parse --verify --quiet v1.0.0^{commit}": echouee(),
      },
    },
    `La version « v1.0.0 » que le dépôt porte est inconnue du produit ; ${INTACT}`,
  ],
  [
    "version désignée qui n'est pas une suite",
    {
      reponses: {
        ...DEJA_PREPARE,
        "show HEAD:VERSION": reussie("v3.0.0\n"),
        "produit: rev-parse --verify --quiet v3.0.0^{commit}": reussie("c3\n"),
        [`produit: rev-parse --verify --quiet ${VERSION}^{commit}`]: reussie("c2\n"),
        "produit: merge-base --is-ancestor c3 c2": echouee(),
      },
    },
    `La version « ${VERSION} » n'est pas une suite de la version « v3.0.0 » que le dépôt porte ; ${INTACT}`,
  ],
  [
    "extraction de la version en échec",
    { reponses: { "extraire la version": echouee() } },
    `L'extraction de la version « ${VERSION} » a échoué ; ${INTACT}`,
  ],
  [
    "contenu du dépôt impossible à reprendre",
    { reponses: { ...DEJA_PREPARE, "reprendre le contenu": echouee() } },
    "Le contenu du dépôt n’a pas pu être repris ; le dépôt n’a pas été modifié.",
  ],
  [
    "produit sans branche des images",
    {
      extraits: { "content/medias/a.json": FICHE("a") },
      reponses: {
        "produit: rev-parse --verify --quiet refs/remotes/origin/media": echouee(),
        "produit: rev-parse --verify --quiet refs/heads/media": echouee(),
      },
    },
    "Aucune branche media dans le produit pour reprendre les images de départ ; le dépôt n’a pas été modifié.",
  ],
  [
    "images impossibles à reprendre",
    { extraits: { "content/medias/a.json": FICHE("a") }, reponses: { "reprendre les images": echouee() } },
    "Les images de départ n’ont pas pu être reprises ; le dépôt n’a pas été modifié.",
  ],
];

describe("la préparation s'arrête avant d'écrire dans le dépôt", () => {
  it.each(REFUS)("SC-01a — %s : le message dit le dépôt non modifié, et il l'est resté", async (_cas, scenario, message) => {
    const issue = await jouer(scenario);

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([message]);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("SC-01b — des modifications non enregistrées arrêtent la préparation, chaque chemin est nommé", async () => {
    const issue = await jouer({
      reponses: { "status --porcelain --ignored=no": reussie(" M content/pages/accueil.json\n?? notes.txt\nD  VERSION\n") },
    });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([
      `${CIBLE} porte des modifications non enregistrées : content/pages/accueil.json, notes.txt, VERSION ; ${INTACT}`,
    ]);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("SC-01c — une image désignée absente de la liste de la source arrête la préparation en la nommant", async () => {
    const issue = await jouer({
      extraits: {
        "content/medias/a.json": FICHE("a"),
        "content/medias/atelier.json": FICHE("atelier"),
        "content/medias/facade.json": FICHE("facade"),
      },
    });

    expect(issue.commandes).toContain("produit: ls-tree -r --name-only refs/remotes/origin/media -- medias/");
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([`Images de départ introuvables dans le produit : atelier, facade ; ${INTACT}`]);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });
});

describe("le disque refuse un accès avant toute écriture dans le dépôt (issue #503)", () => {
  const refuse = (geste: string) => (): never => {
    throw Object.assign(new Error(`EACCES: permission denied, ${geste}`), { code: "EACCES" });
  };
  const aLEcart = (geste: string) =>
    `Le disque a refusé un accès pendant la préparation, faite à l'écart dans un dossier temporaire (EACCES: permission denied, ${geste}). Le dépôt n'a pas été modifié.`;

  it.each<[string, Scenario["saboter"], string]>([
    ["le dossier temporaire ne se crée pas", (a) => ({ ...a, creerUnDossierTemporaire: refuse("mkdtemp") }), aLEcart("mkdtemp")],
    ["un fichier préparé ne s'écrit pas", (a) => ({ ...a, ecrire: refuse("open") }), aLEcart("open")],
    [
      "les fichiers du dépôt ne se listent pas",
      (a) => ({ ...a, lister: (dossier) => (dossier === CIBLE ? refuse("scandir")() : a.lister(dossier)) }),
      `La lecture des fichiers de ${CIBLE} a échoué : EACCES: permission denied, scandir. Le dépôt n'a pas été modifié.`,
    ],
  ])("%s : le refus est expliqué, et le dépôt est intact", async (_cas, saboter, message) => {
    const issue = await jouer({ saboter });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([message]);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("un défaut de l'outil n'est pas maquillé en refus du disque", async () => {
    const defaut = Object.assign(new TypeError("défaut de l'outil"), { code: "ERR_INVALID_ARG_TYPE" });
    const saboter: Scenario["saboter"] = (a) => ({
      ...a,
      creerUnDossierTemporaire: () => {
        throw defaut;
      },
    });
    await expect(jouer({ saboter })).rejects.toBe(defaut);
  });
});

const LISTE = "produit: ls-tree -r --name-only refs/remotes/origin/media -- medias/";
const LISTE_NON_LUE = /liste des images[^;]*n['’]a pas pu être lue/i;

/** Une commande que le poste ne trouve pas : le lanceur le signale à part du code de retour. */
const absente: SortieDeCommande = { code: 127, stdout: "", stderr: "", introuvable: true };

const COMMANDES_ABSENTES: [string, string, Scenario][] = [
  [
    "git, dès la première commande",
    "git",
    { reponses: { [`produit: rev-parse --verify --quiet ${VERSION}^{commit}`]: absente } },
  ],
  ["git, à la lecture de l'état du dépôt", "git", { reponses: { "status --porcelain --ignored=no": absente } }],
  [
    "git, à la recherche de la source des images",
    "git",
    {
      extraits: { "content/medias/a.json": FICHE("a") },
      reponses: { "produit: rev-parse --verify --quiet refs/remotes/origin/media": absente },
    },
  ],
  ["sh, à l'extraction de la version", "sh", { reponses: { "extraire la version": absente } }],
  ["sh, à la reprise du contenu", "sh", { reponses: { ...DEJA_PREPARE, "reprendre le contenu": absente } }],
  [
    "sh, à la reprise des images",
    "sh",
    { extraits: { "content/medias/a.json": FICHE("a") }, reponses: { "reprendre les images": absente } },
  ],
];

describe("une lecture échouée est rapportée sous sa cause", () => {
  it("SC-02a — un état du dépôt illisible est dit illisible, sans annoncer de modifications", async () => {
    const issue = await jouer({
      reponses: { "status --porcelain --ignored=no": echouee(128, "fatal: index abîmé\nseconde ligne\n") },
    });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(/l['’]état du dépôt n['’]a pas pu être lu/i);
    expect(issue.erreurs[0]).toContain("fatal: index abîmé");
    expect(issue.erreurs[0]).not.toContain("seconde ligne");
    expect(issue.erreurs[0]).not.toMatch(/modifications non enregistrées/i);
    expect(issue.erreurs[0]?.endsWith(INTACT)).toBe(true);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("SC-02b — avec des images désignées, une liste illisible n'est pas dite comme des images introuvables", async () => {
    const issue = await jouer({
      extraits: { "content/medias/a.json": FICHE("a") },
      reponses: { [LISTE]: echouee(128, "fatal: objet abîmé\n") },
    });

    expect(issue.commandes).toContain(LISTE);
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(LISTE_NON_LUE);
    expect(issue.erreurs[0]).not.toMatch(/introuvable/i);
    expect(issue.erreurs[0]?.endsWith(INTACT)).toBe(true);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("SC-02c — sans image désignée, une liste illisible arrête aussi la préparation", async () => {
    const issue = await jouer({ reponses: { [LISTE]: echouee(128, "fatal: objet abîmé\n") } });

    expect(issue.commandes).toContain(LISTE);
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(LISTE_NON_LUE);
    expect(issue.erreurs[0]?.endsWith(INTACT)).toBe(true);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it.each(COMMANDES_ABSENTES)("SC-02d — %s introuvable : la commande est nommée", async (_cas, commande, scenario) => {
    const issue = await jouer(scenario);

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]?.startsWith(messageDeCommandeIntrouvable(commande))).toBe(true);
    expect(issue.erreurs[0]).toMatch(/le dépôt n'a pas été modifié\.$/i);
    expect(issue.erreurs[0]).not.toMatch(/(version|dépôt|image)[^.;]*introuvable/i);
    expect(issue.apres).toEqual(issue.avant);
    expect(ecritures(issue.commandes)).toEqual([]);
  });
});

describe("préparation du dépôt, une commande introuvable : ce qui n'a pas été écrit est dit une seule fois", () => {
  it.each(COMMANDES_ABSENTES)(
    "SC-01a — préparation, %s introuvable : la commande, puis la seule phrase sur le dépôt",
    async (_cas, commande, scenario) => {
      const issue = await jouer(scenario);

      expect(issue.erreurs).toEqual([
        `La commande « ${commande} » est introuvable sur ce poste ; l'installer, puis relancer. Le dépôt n'a pas été modifié.`,
      ]);
    },
  );
});

const AJOUT = "add --all";
const RESTAURATION = "reset --hard HEAD";
const NETTOYAGE = "clean -fd";
const VIDAGE_DE_L_INDEX = "read-tree --empty";
const enregistrement = (contenu: string) =>
  `commit --no-gpg-sign --quiet -m livraison : ColibriCMS ${VERSION}, ${contenu}`;
const REJEU = enregistrement("contenu du site gardé");
const PREMIER = enregistrement("contenu de départ");

const REMIS = /remis dans son état d['’]avant\.$/i;
const RESTE_MODIFIE = /resté modifié/i;
const DIT_INTACT = /n['’]a pas été modifié/i;

/** Fait lever une fois l'accès au disque : au premier retrait dans le dépôt, ou à la copie qui suit la première. */
function disqueQuiLache(operation: "copier" | "retirer"): (acces: FichiersDuPoste) => FichiersDuPoste {
  return (acces) => {
    let appels = 0;
    const lacher = (chemin: string, rang: number) => {
      if (!chemin.startsWith(`${CIBLE}/`)) return;
      appels += 1;
      if (appels === rang) throw new Error("ENOSPC : disque plein");
    };
    if (operation === "retirer") {
      return {
        ...acces,
        retirer: (chemin) => {
          lacher(chemin, 1);
          acces.retirer(chemin);
        },
      };
    }
    return {
      ...acces,
      copier: (source, destination) => {
        lacher(destination, 2);
        acces.copier(source, destination);
      },
    };
  };
}

/** Laisse écrire, puis refuse tout retrait dans le dépôt : sur un dépôt vide, la remise en état ne peut aboutir. */
function retraitRefuseApresLaCopie(acces: FichiersDuPoste): FichiersDuPoste {
  let copie = false;
  return {
    ...acces,
    copier: (source, destination) => {
      if (destination.startsWith(`${CIBLE}/`)) copie = true;
      acces.copier(source, destination);
    },
    retirer: (chemin) => {
      if (copie && chemin.startsWith(`${CIBLE}/`)) throw new Error("EACCES : retrait refusé");
      acces.retirer(chemin);
    },
  };
}

const ECHEC = echouee(128, "fatal: index verrouillé\n");

const ECHECS_D_ENREGISTREMENT: [string, string, Record<string, SortieDeCommande>][] = [
  ["l'ajout des fichiers", "git add a échoué", { [AJOUT]: ECHEC }],
  ["l'enregistrement", "git commit a échoué", { [REJEU]: ECHEC }],
];

/** Un rejeu qui a quelque chose à enregistrer. */
const REJEU_A_ENREGISTRER: Record<string, SortieDeCommande> = { ...DEJA_PREPARE, "diff --cached --quiet": echouee() };

describe("un arrêt pendant l'écriture remet le dépôt dans son état d'avant", () => {
  it.each(ECHECS_D_ENREGISTREMENT)(
    "SC-03a — dépôt déjà préparé, %s échoue : l'étape est nommée et le dépôt est remis",
    async (_cas, etape, reponses) => {
      const issue = await jouer({ reponses: { ...REJEU_A_ENREGISTRER, ...reponses } });

      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toContain(etape);
      expect(issue.erreurs[0]).toContain("fatal: index verrouillé");
      expect(issue.erreurs[0]).toMatch(REMIS);
      expect(issue.erreurs[0]).not.toMatch(DIT_INTACT);
      expect(issue.commandes.slice(-2)).toEqual([RESTAURATION, NETTOYAGE]);
    },
  );

  it("SC-03a — git introuvable au moment d'enregistrer : le dépôt est remis aussi", async () => {
    const issue = await jouer({ reponses: { ...REJEU_A_ENREGISTRER, [REJEU]: absente } });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("la commande « git » est introuvable sur ce poste");
    expect(issue.erreurs[0]).not.toMatch(/rien n['’]a été écrit/i);
    expect(issue.erreurs[0]).toMatch(REMIS);
    expect(issue.commandes.slice(-2)).toEqual([RESTAURATION, NETTOYAGE]);
  });

  it("SC-03b — dépôt vide, l'enregistrement échoue : plus aucun fichier, et le dépôt est dit remis", async () => {
    const issue = await jouer({ reponses: { [PREMIER]: ECHEC } });

    expect(issue.commandes).toContain(PREMIER);
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("git commit a échoué");
    expect(issue.erreurs[0]).toMatch(REMIS);
    expect(Object.keys(issue.apres)).toEqual([`${CIBLE}/.git/HEAD`]);
    expect(issue.commandes).not.toContain(RESTAURATION);
    expect(issue.commandes.at(-1)).toBe(VIDAGE_DE_L_INDEX);
  });

  it("SC-03c — la copie échoue après avoir commencé : l'arrêt le dit et le dépôt est remis", async () => {
    const issue = await jouer({ saboter: disqueQuiLache("copier") });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(/copi/i);
    expect(issue.erreurs[0]).toContain("ENOSPC : disque plein");
    expect(issue.erreurs[0]).toMatch(REMIS);
    expect(Object.keys(issue.apres)).toEqual([`${CIBLE}/.git/HEAD`]);
    expect(ecritures(issue.commandes)).toEqual([]);
  });

  it("SC-03c — le retrait qui précède la copie échoue : le dépôt est remis de la même façon", async () => {
    const issue = await jouer({ reponses: DEJA_PREPARE, saboter: disqueQuiLache("retirer") });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("ENOSPC : disque plein");
    expect(issue.erreurs[0]).toMatch(REMIS);
    expect(issue.commandes.slice(-2)).toEqual([RESTAURATION, NETTOYAGE]);
  });

  it.each([RESTAURATION, NETTOYAGE])(
    "SC-03d — l'enregistrement puis « git %s » échouent : resté modifié, avec la commande de remise en état",
    async (commande) => {
      const issue = await jouer({
        reponses: { ...REJEU_A_ENREGISTRER, [REJEU]: ECHEC, [commande]: echouee(128, "fatal: accès refusé\n") },
      });

      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toContain("git commit a échoué");
      expect(issue.erreurs[0]).toMatch(RESTE_MODIFIE);
      expect(issue.erreurs[0]).toContain(`git -C ${CIBLE} ${RESTAURATION}`);
      expect(issue.erreurs[0]).toContain(`git -C ${CIBLE} ${NETTOYAGE}`);
      expect(issue.erreurs[0]).not.toMatch(DIT_INTACT);
      expect(issue.erreurs[0]).not.toMatch(/remis dans son état d['’]avant/i);
    },
  );

  it("SC-03d — dépôt vide dont la remise en état échoue : resté modifié, sans commande qui vise un enregistrement absent", async () => {
    const issue = await jouer({ reponses: { [PREMIER]: ECHEC }, saboter: retraitRefuseApresLaCopie });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(RESTE_MODIFIE);
    expect(issue.erreurs[0]).toContain(CIBLE);
    expect(issue.erreurs[0]).toContain(`git -C ${CIBLE} read-tree --empty && git -C ${CIBLE} clean -ffdx`);
    expect(issue.erreurs[0]).not.toContain(RESTAURATION);
    expect(issue.erreurs[0]).not.toMatch(DIT_INTACT);
  });

  it("SC-03d — dépôt vide, l'enregistrement puis le vidage de l'index échouent : resté modifié", async () => {
    const issue = await jouer({
      reponses: { [PREMIER]: ECHEC, [VIDAGE_DE_L_INDEX]: echouee(128, "fatal: accès refusé\n") },
    });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(RESTE_MODIFIE);
    expect(issue.erreurs[0]).not.toMatch(DIT_INTACT);
    expect(issue.erreurs[0]).not.toMatch(/remis dans son état d['’]avant/i);
  });
});

/** Chemin de dépôt de 244 caractères : la raison de l'index verrouillé y fait 300 caractères, la borne retenue. */
const CHEMIN_LONG = `/home/client/${"a".repeat(231)}`;
const RAISON_DE_L_INDEX = `fatal: Unable to create '${CHEMIN_LONG}/.git/index.lock': File exists.`;
const VERROU = echouee(128, `${RAISON_DE_L_INDEX}\n\nAnother git process seems to be running in this repository.\n`);

const SECOURS_DU_DEPOT_PREPARE = `git -C ${CIBLE} ${RESTAURATION} && git -C ${CIBLE} ${NETTOYAGE}`;
const SECOURS_DU_DEPOT_VIDE = `git -C ${CIBLE} ${VIDAGE_DE_L_INDEX} && git -C ${CIBLE} clean -ffdx`;

/** La raison de la remise en état se lit après l'état du dépôt et avant la commande de secours, qui ne change pas. */
function attendreLaRaisonAvantLeSecours(message: string, raison: string, secours: string) {
  const [avantLeSecours = ""] = message.split("lancez : ");
  const apresLEtat = avantLeSecours.slice(avantLeSecours.search(RESTE_MODIFIE));
  expect(avantLeSecours).toMatch(RESTE_MODIFIE);
  expect(apresLEtat).toContain(raison);
  expect(message.endsWith(`lancez : ${secours}`), message).toBe(true);
}

/** Les deux formes de la remise en état, et chacune des commandes qu'elles lancent. */
const COMMANDES_DE_LA_REMISE: [string, string, Record<string, SortieDeCommande>, string][] = [
  ["dépôt déjà préparé", RESTAURATION, { ...REJEU_A_ENREGISTRER, [REJEU]: ECHEC }, SECOURS_DU_DEPOT_PREPARE],
  ["dépôt déjà préparé", NETTOYAGE, { ...REJEU_A_ENREGISTRER, [REJEU]: ECHEC }, SECOURS_DU_DEPOT_PREPARE],
  ["dépôt vide", VIDAGE_DE_L_INDEX, { [PREMIER]: ECHEC }, SECOURS_DU_DEPOT_VIDE],
];

describe("une remise en état qui échoue dit pourquoi (change 027, ticket 02)", () => {
  it.each(COMMANDES_DE_LA_REMISE)(
    "SC-02a — %s, « git %s » échoue en donnant sa raison : les deux raisons, entières même sur un chemin long",
    async (_etat, commande, reponses, secours) => {
      const issue = await jouer({ reponses: { ...reponses, [commande]: VERROU } });

      expect(RAISON_DE_L_INDEX, "témoin : la raison est à la borne").toHaveLength(300);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toContain("git commit a échoué");
      expect(issue.erreurs[0]).toContain("fatal: index verrouillé");
      attendreLaRaisonAvantLeSecours(issue.erreurs[0] ?? "", RAISON_DE_L_INDEX, secours);
      expect(issue.erreurs[0], "seule la première ligne de l'erreur est citée").not.toContain("Another git process");
    },
  );

  it("SC-02a — la commande de la remise en état est introuvable : elle est dite comme telle, après l'échec de l'enregistrement", async () => {
    const issue = await jouer({ reponses: { ...REJEU_A_ENREGISTRER, [REJEU]: ECHEC, [RESTAURATION]: absente } });

    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("fatal: index verrouillé");
    attendreLaRaisonAvantLeSecours(issue.erreurs[0] ?? "", "introuvable", SECOURS_DU_DEPOT_PREPARE);
  });

  it("SC-02b — dépôt vide, le retrait d'un fichier écrit est refusé : resté modifié, avec la raison du refus et la commande", async () => {
    const issue = await jouer({ reponses: { [PREMIER]: ECHEC }, saboter: retraitRefuseApresLaCopie });

    expect(issue.code).toBe(1);
    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toContain("git commit a échoué");
    attendreLaRaisonAvantLeSecours(issue.erreurs[0] ?? "", "EACCES : retrait refusé", SECOURS_DU_DEPOT_VIDE);
  });

  const MUETTES: [string, string][] = [
    ["aucune sortie d'erreur", ""],
    ["une ligne vide", "\n"],
  ];

  it.each(COMMANDES_DE_LA_REMISE.flatMap((cas) => MUETTES.map((muette) => [...cas, ...muette] as const)))(
    "SC-02c — %s, « git %s » échoue sans rien dire (%#) : resté modifié, la commande, aucune raison vide",
    async (_etat, commande, reponses, secours, _sortie, stderr) => {
      const issue = await jouer({ reponses: { ...reponses, [commande]: echouee(128, stderr) } });

      expect(issue.erreurs).toEqual([
        `git commit a échoué dans ${CIBLE} : fatal: index verrouillé. Le dépôt est resté modifié. Pour le remettre dans son état d'avant, lancez : ${secours}`,
      ]);
    },
  );
});

const CREATION = `worktree add --quiet --orphan -b media ${ARBRE_DES_IMAGES}`;
const RETRAIT_DE_L_ARBRE = `worktree remove --force ${ARBRE_DES_IMAGES}`;
const RETRAIT_DE_LA_BRANCHE = "branch -D media";
const POSE_DES_IMAGES = "commit --no-gpg-sign --quiet --allow-empty -m livraison : images de départ";
const POSE_DES_IMAGES_COPIEES = "commit --no-gpg-sign --quiet -m livraison : images de départ";

const PRINCIPAL_FAIT =
  /\. (le commit|l['’]enregistrement) principal est fait ; rejouer la même commande amorcera la branche des images\.$/i;

/** Des images reprises à copier, et une copie vers l'arbre de la branche des images qui lève. */
const COPIE_QUI_LACHE: Scenario = {
  extraits: { "content/medias/a.json": FICHE("a") },
  disque: { [`${OCTETS}/medias/a.png`]: "octets" },
  saboter: (acces) => ({
    ...acces,
    copier: (source, destination) => {
      if (destination.startsWith(`${ARBRE_DES_IMAGES}/`)) throw new Error("ENOSPC : disque plein");
      acces.copier(source, destination);
    },
  }),
};

const ARRETS_DE_L_AMORCE: [string, Scenario, string[]][] = [
  ["à sa création", { reponses: { [CREATION]: ECHEC } }, ["n'a pas pu être créée", "fatal: index verrouillé"]],
  ["à la copie des images", COPIE_QUI_LACHE, ["ENOSPC : disque plein"]],
  [
    "à leur ajout",
    { reponses: { [`images: ${AJOUT}`]: ECHEC } },
    ["n'ont pas pu être ajoutées", "fatal: index verrouillé"],
  ],
  [
    "à son enregistrement",
    { reponses: { [POSE_DES_IMAGES]: ECHEC } },
    ["git commit a échoué sur la branche des images", "fatal: index verrouillé"],
  ],
];

describe("un arrêt sur la branche des images dit que l'enregistrement principal est fait", () => {
  it.each(ARRETS_DE_L_AMORCE)(
    "SC-04a — l'amorce échoue %s : le message le dit, et rien ne reste qui gêne un rejeu",
    async (_cas, scenario, causes) => {
      const issue = await jouer(scenario);

      expect(issue.commandes, "témoin : l'enregistrement principal est posé").toContain(PREMIER);
      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      for (const cause of causes) expect(issue.erreurs[0]).toContain(cause);
      expect(issue.erreurs[0]).toMatch(PRINCIPAL_FAIT);
      expect(issue.erreurs[0]).not.toContain("..");
      expect(issue.erreurs[0]).not.toMatch(DIT_INTACT);
      // Le ménage de l'amorce : ni arbre de travail temporaire, ni branche des images à moitié créée.
      expect(issue.commandes.slice(-2)).toEqual([RETRAIT_DE_L_ARBRE, RETRAIT_DE_LA_BRANCHE]);
      expect(issue.commandes).not.toContain(POSE_DES_IMAGES_COPIEES);
      // L'enregistrement principal n'est pas défait.
      expect(Object.keys(issue.apres)).toContain(`${CIBLE}/instance.json`);
      for (const defaire of [RESTAURATION, NETTOYAGE, VIDAGE_DE_L_INDEX]) {
        expect(issue.commandes).not.toContain(defaire);
      }
    },
  );
});

const POSE = `${CIBLE} : ColibriCMS ${VERSION}, fichier d'instance posé.`;
const RIEN_A_ENREGISTRER = `${CIBLE} est déjà préparé depuis ${VERSION} : rien à enregistrer.`;
const IMAGES_POSEES = "Branche des images posée avec les images du contenu de départ.";
const A_ENVOYER = `À envoyer : git -C ${CIBLE} push -u origin HEAD:main`;

/** Un rejeu dont les fichiers écrits sont ceux que le dépôt porte déjà. */
const REJEU_IDENTIQUE: Record<string, SortieDeCommande> = { ...DEJA_PREPARE, "diff --cached --quiet": reussie() };

/** Ce que dit une préparation qui aboutit, dans l'ordre. */
const REUSSITES: [string, Scenario, string[]][] = [
  ["premier remplissage", {}, [POSE, IMAGES_POSEES, `${A_ENVOYER} puis git push origin media`]],
  ["rejeu qui a quelque chose à enregistrer", { reponses: REJEU_A_ENREGISTRER }, [POSE, A_ENVOYER]],
  ["rejeu sans rien de nouveau", { reponses: REJEU_IDENTIQUE }, [RIEN_A_ENREGISTRER, A_ENVOYER]],
  [
    "rejeu qui amorce une branche des images manquante",
    { reponses: { ...REJEU_IDENTIQUE, "remote get-url origin": echouee(), "rev-parse --verify --quiet refs/heads/media": echouee() } },
    [RIEN_A_ENREGISTRER, IMAGES_POSEES, `${A_ENVOYER} puis git push origin media`],
  ],
];

describe("une préparation qui aboutit dit ce qu'elle a fait et ce qu'il reste à envoyer", () => {
  it.each(REUSSITES)("%s", async (_cas, scenario, messages) => {
    const issue = await jouer(scenario);

    expect(issue.code).toBe(0);
    expect(issue.erreurs).toEqual([]);
    expect(issue.messages).toEqual(messages);
  });
});

/** Les trois étapes qui lancent `tar` par le `sh` du poste, chacune avec le scénario qui y mène et le refus qui la nomme. */
const ETAPES_AVEC_TAR: [string, string, Scenario, string][] = [
  ["l'extraction de la version", "extraire la version", {}, `L'extraction de la version « ${VERSION} » a échoué`],
  ["la reprise du contenu", "reprendre le contenu", { reponses: DEJA_PREPARE }, "Le contenu du dépôt n’a pas pu être repris"],
  [
    "la reprise des images",
    "reprendre les images",
    { extraits: { "content/medias/a.json": FICHE("a") } },
    "Les images de départ n’ont pas pu être reprises",
  ],
];

/** Joue le scénario d'une étape avec l'issue voulue de son script, et au besoin celle de `tar --version`. */
function jouerLEtape(scenario: Scenario, script: string, issue: SortieDeCommande, tar: Record<string, SortieDeCommande> = {}) {
  return jouer({ ...scenario, reponses: { ...scenario.reponses, [script]: issue, ...tar } });
}

const SH_SANS_TAR = echouee(127, "sh: 1: tar: not found\n");
const COMMANDE_DITE_INTROUVABLE = /est introuvable sur ce poste/i;
const DEPOT_DIT_INTACT = /le dépôt n['’]a pas été modifié/i;

/** Une raison par étape, plus longue que l’ancienne borne de 64 et tenant dans celle d’une raison : elle doit se lire en entier. */
const RAISONS: Record<string, string> = {
  "extraire la version": `tar: ${CHEMIN_LONG}/a.json: Cannot write: No space left on device`,
  "reprendre le contenu": "fatal: pathspec 'content' did not match any files in the current repository HEAD",
  "reprendre les images": "fatal: unable to read 9f2c41d07a6b3e58c1f0a4d2b7e9c6815d3fa024 from the object database",
};

describe("la commande d'extraction absente du poste est nommée (change 027, ticket 03)", () => {
  it.each(ETAPES_AVEC_TAR)(
    "SC-03a — tar introuvable à %s : la commande est nommée avec l'invitation à l'installer, sans refus d'étape",
    async (_cas, script, scenario) => {
      const issue = await jouerLEtape(scenario, script, SH_SANS_TAR, { "tar --version": absente });

      expect(issue.commandes, "témoin : l'étape a été jouée").toContain(script);
      expect(issue.code).toBe(1);
      expect(issue.erreurs).toEqual([`${messageDeCommandeIntrouvable("tar")} Le dépôt n'a pas été modifié.`]);
      expect(issue.apres).toEqual(issue.avant);
      expect(ecritures(issue.commandes)).toEqual([]);
    },
  );

  it.each(ETAPES_AVEC_TAR)(
    "SC-03b — %s échoue et la commande donne sa raison : l'étape est nommée et la raison portée en entier",
    async (_cas, script, scenario, etape) => {
      const raison = RAISONS[script] ?? "";
      const issue = await jouerLEtape(scenario, script, echouee(2, `${raison}\nseconde ligne\n`));

      expect(RAISONS["extraire la version"], "témoin : la plus longue raison tient dans la borne").toHaveLength(295);
      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toContain(etape);
      expect(issue.erreurs[0]).toContain(raison);
      expect(issue.erreurs[0]).not.toContain("seconde ligne");
      expect(issue.erreurs[0]).not.toContain("..");
      expect(issue.erreurs[0]).not.toMatch(COMMANDE_DITE_INTROUVABLE);
      expect(issue.erreurs[0]).toMatch(DEPOT_DIT_INTACT);
      expect(issue.apres).toEqual(issue.avant);
      expect(ecritures(issue.commandes)).toEqual([]);
    },
  );

  it.each(ETAPES_AVEC_TAR)(
    "SC-03b — %s rend 127 alors que tar répond : l'étape est refusée, aucune commande n'est dite introuvable",
    async (_cas, script, scenario, etape) => {
      const issue = await jouerLEtape(scenario, script, echouee(127, "sh: 1: git: Permission denied\n"));

      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toContain(etape);
      expect(issue.erreurs[0]).not.toMatch(COMMANDE_DITE_INTROUVABLE);
      expect(issue.erreurs[0]).toMatch(DEPOT_DIT_INTACT);
      expect(issue.apres).toEqual(issue.avant);
      expect(ecritures(issue.commandes)).toEqual([]);
    },
  );
});

const LECTURE_DES_ARBRES = "worktree list --porcelain";
const LECTURE_DE_LA_BRANCHE = "rev-parse --verify --quiet refs/heads/media";

/** La liste des arbres de travail que git connaît : le dépôt, puis ceux donnés. */
const arbresConnus = (...chemins: string[]) =>
  reussie([CIBLE, ...chemins].map((chemin) => `worktree ${chemin}\nHEAD ${"a".repeat(40)}\n`).join("\n"));

const ARBRE_REFUSE = echouee(128, "fatal: arbre de travail verrouillé\n");
const BRANCHE_REFUSEE = echouee(1, "error: cannot lock ref 'refs/heads/media'\n");
const BRANCHE_INCONNUE = echouee(1, "error: branch 'media' not found\n");

const COMMANDE_DE_L_ARBRE = `git -C ${CIBLE} ${RETRAIT_DE_L_ARBRE}`;
const COMMANDE_DE_LA_BRANCHE = `git -C ${CIBLE} ${RETRAIT_DE_LA_BRANCHE}`;

const PRINCIPAL_DIT_FAIT = /(le commit|l['’]enregistrement) principal est fait/i;
const REJEU_APRES_LE_MENAGE = /avant de rejouer|rejouer ensuite la même commande/i;
const ARBRE_DIT_RESTE = /arbre de travail[^.]*rest/i;
const BRANCHE_DITE_RESTEE = /branche des images[^.]*rest/i;

const ECHEC_DE_LA_POSE: Record<string, SortieDeCommande> = { [POSE_DES_IMAGES]: ECHEC };
const CAUSE_ET_REJEU_PROMIS =
  "git commit a échoué sur la branche des images : fatal: index verrouillé. Le commit principal est fait ; rejouer la même commande amorcera la branche des images.";

/** Vrai si la lecture a été lancée après le retrait désigné. */
const lueApres = (commandes: string[], retrait: string, lecture: string) =>
  commandes.includes(retrait) && commandes.lastIndexOf(lecture) > commandes.indexOf(retrait);

/** Un message qui suspend le rejeu à un ménage : principal fait, commande donnée, rejeu seulement après elle. */
function attendreUnMenageAFinir(erreurs: string[], commande: string): string {
  expect(erreurs).toHaveLength(1);
  const message = erreurs[0] ?? "";
  expect(message).toContain("git commit a échoué sur la branche des images");
  expect(message).toMatch(PRINCIPAL_DIT_FAIT);
  expect(message, "le rejeu seul n'est pas promis").not.toMatch(PRINCIPAL_FAIT);
  expect(message).toContain(commande);
  expect(message).toMatch(REJEU_APRES_LE_MENAGE);
  expect(message).not.toContain("..");
  expect(message).not.toContain("()");
  expect(message).not.toMatch(DIT_INTACT);
  return message;
}

describe("le rejeu n'est promis que si le ménage de la branche des images est fait (change 027, ticket 04)", () => {
  it.each(ARRETS_DE_L_AMORCE)(
    "SC-04a — l'amorce échoue %s, les retraits rendent un échec mais rien ne reste : constaté, le rejeu est promis",
    async (_cas, scenario) => {
      const issue = await jouer({
        ...scenario,
        auMenage: {
          [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE,
          [RETRAIT_DE_LA_BRANCHE]: BRANCHE_INCONNUE,
          [LECTURE_DES_ARBRES]: arbresConnus("/ailleurs/branche-media"),
          [LECTURE_DE_LA_BRANCHE]: echouee(1),
        },
      });

      expect(lueApres(issue.commandes, RETRAIT_DE_L_ARBRE, LECTURE_DES_ARBRES), "les arbres restants sont lus").toBe(true);
      expect(lueApres(issue.commandes, RETRAIT_DE_LA_BRANCHE, LECTURE_DE_LA_BRANCHE), "la branche restante est lue").toBe(true);
      expect(issue.code).toBe(1);
      expect(issue.erreurs).toHaveLength(1);
      expect(issue.erreurs[0]).toMatch(PRINCIPAL_FAIT);
      expect(issue.erreurs[0]).not.toContain("worktree remove");
      expect(issue.erreurs[0]).not.toContain(RETRAIT_DE_LA_BRANCHE);
    },
  );

  it("SC-04b — la branche sans enregistrement est dite inexistante par son retrait : le rejeu est promis, aucun ménage annoncé", async () => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_INCONNUE, [LECTURE_DE_LA_BRANCHE]: echouee(1) },
    });

    expect(lueApres(issue.commandes, RETRAIT_DE_LA_BRANCHE, LECTURE_DE_LA_BRANCHE), "la branche restante est lue").toBe(true);
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([CAUSE_ET_REJEU_PROMIS]);
  });

  it("SC-04c — la branche reste, son retrait refusé : dite restée avec la raison, et la commande qui la retire seule", async () => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE, [LECTURE_DE_LA_BRANCHE]: reussie(`${"c".repeat(40)}\n`) },
    });

    expect(issue.code).toBe(1);
    const message = attendreUnMenageAFinir(issue.erreurs, COMMANDE_DE_LA_BRANCHE);
    expect(message).toMatch(BRANCHE_DITE_RESTEE);
    expect(message).toContain("cannot lock ref 'refs/heads/media'");
    expect(message).not.toContain("worktree remove");
  });

  it("SC-04c — la commande de retrait de la branche est introuvable : la branche est dite restée, la raison comme telle", async () => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_LA_BRANCHE]: absente, [LECTURE_DE_LA_BRANCHE]: absente },
    });

    const message = attendreUnMenageAFinir(issue.erreurs, COMMANDE_DE_LA_BRANCHE);
    expect(message).toContain("introuvable");
  });

  it.each([
    ["sous le chemin demandé", ARBRE_DES_IMAGES],
    ["sous un chemin résolu autrement", `/private${ARBRE_DES_IMAGES}`],
  ])("SC-04d — l'arbre de travail reste connu du dépôt %s : dit resté, avec la commande qui le retire seul", async (_cas, chemin) => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE, [LECTURE_DES_ARBRES]: arbresConnus(chemin) },
    });

    expect(issue.code).toBe(1);
    // Le chemin rendu par git est celui qu'il accepte de retirer une fois le dossier temporaire supprimé.
    const message = attendreUnMenageAFinir(issue.erreurs, `git -C ${CIBLE} worktree remove --force ${chemin}`);
    expect(message).toMatch(ARBRE_DIT_RESTE);
    expect(message).toContain("fatal: arbre de travail verrouillé");
    expect(message).not.toContain(RETRAIT_DE_LA_BRANCHE);
  });

  it("SC-04d — l'arbre et la branche restent : les deux commandes, l'arbre d'abord, séparées par « ; »", async () => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: {
        [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE,
        [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE,
        [LECTURE_DES_ARBRES]: arbresConnus(ARBRE_DES_IMAGES),
        [LECTURE_DE_LA_BRANCHE]: reussie(),
      },
    });

    const message = attendreUnMenageAFinir(issue.erreurs, COMMANDE_DE_L_ARBRE);
    expect(message).toMatch(new RegExp(`${COMMANDE_DE_L_ARBRE} ?; ${COMMANDE_DE_LA_BRANCHE}`));
  });

  it.each([
    [
      "les arbres de travail",
      { [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE, [LECTURE_DES_ARBRES]: echouee(128, "fatal: liste illisible\n") },
      COMMANDE_DE_L_ARBRE,
    ],
    [
      "la branche",
      { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE, [LECTURE_DE_LA_BRANCHE]: echouee(128, "fatal: référence illisible\n") },
      COMMANDE_DE_LA_BRANCHE,
    ],
  ])("SC-04e — le retrait échoue et la lecture de ce qui reste aussi (%s) : pas de rejeu seul, la commande est donnée", async (_cas, auMenage, commande) => {
    const issue = await jouer({ reponses: ECHEC_DE_LA_POSE, auMenage });

    expect(issue.code).toBe(1);
    attendreUnMenageAFinir(issue.erreurs, commande);
  });
  it.each([
    [
      "les arbres de travail",
      { [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE, [LECTURE_DES_ARBRES]: echouee(128, "fatal: liste illisible\n") },
      /arbre de travail temporaire est peut-être resté, cela n'a pas pu être vérifié/,
    ],
    [
      "la branche",
      { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE, [LECTURE_DE_LA_BRANCHE]: echouee(128, "fatal: référence illisible\n") },
      /branche des images est peut-être restée, cela n'a pas pu être vérifié/,
    ],
  ])("SC-04e — ce qui n'a pas pu être lu (%s) est dit peut-être resté, jamais resté pour sûr", async (_cas, auMenage, formule) => {
    const issue = await jouer({ reponses: ECHEC_DE_LA_POSE, auMenage });

    expect(issue.erreurs).toHaveLength(1);
    expect(issue.erreurs[0]).toMatch(formule);
  });

  it("SC-04c — une branche constatée restée n'est pas dite « peut-être » restée", async () => {
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE, [LECTURE_DE_LA_BRANCHE]: reussie(`${"c".repeat(40)}\n`) },
    });

    expect(issue.erreurs[0]).toMatch(BRANCHE_DITE_RESTEE);
    expect(issue.erreurs[0]).not.toContain("peut-être");
  });

  it("SC-04d — l'arbre resté est reconnu quand git rend son dossier temporaire sous un autre dossier parent", async () => {
    const ailleurs = `/autre/racine/${ARBRE_DES_IMAGES.split("/").slice(-2).join("/")}`;
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_L_ARBRE]: ARBRE_REFUSE, [LECTURE_DES_ARBRES]: arbresConnus(ailleurs) },
    });

    expect(ailleurs.endsWith(ARBRE_DES_IMAGES), "témoin : le dossier parent est bien remplacé").toBe(false);
    const message = attendreUnMenageAFinir(issue.erreurs, `git -C ${CIBLE} worktree remove --force ${ailleurs}`);
    expect(message).toMatch(ARBRE_DIT_RESTE);
  });

  it("SC-04e — la lecture de la branche est introuvable avec le code 1 du lanceur : la branche n'est pas tenue pour absente", async () => {
    const introuvableAuCodeUn: SortieDeCommande = { code: 1, stdout: "", stderr: "", introuvable: true };
    const issue = await jouer({
      reponses: ECHEC_DE_LA_POSE,
      auMenage: { [RETRAIT_DE_LA_BRANCHE]: BRANCHE_REFUSEE, [LECTURE_DE_LA_BRANCHE]: introuvableAuCodeUn },
    });

    const message = attendreUnMenageAFinir(issue.erreurs, COMMANDE_DE_LA_BRANCHE);
    expect(message).toMatch(/branche des images est peut-être restée/);
  });
});

/** Le dépôt du client a reçu un autre enregistrement que le dernier du clone ; git dit s'il en est un ancêtre. */
const RECU_PAR_LE_CLIENT = "b".repeat(40);
const QUESTION_D_ASCENDANCE = `merge-base --is-ancestor ${RECU_PAR_LE_CLIENT} HEAD`;
const tetesDifferentes = (ascendance: SortieDeCommande): Record<string, SortieDeCommande> => ({
  ...REJEU_IDENTIQUE,
  "ls-remote --heads origin main": reussie(`${RECU_PAR_LE_CLIENT}\trefs/heads/main\n`),
  [QUESTION_D_ASCENDANCE]: ascendance,
});
const PAS_A_JOUR = `Le clone n'est pas à jour : il ne porte pas le même dernier enregistrement que le dépôt du client ; ${INTACT}`;

describe("un clone en avance sur le dépôt du client est accepté (change 028, ticket 01)", () => {
  it("SC-01a — le clone porte tout ce que le dépôt du client a reçu et un enregistrement non envoyé : pas d'arrêt, la préparation se poursuit", async () => {
    const issue = await jouer({ reponses: tetesDifferentes(reussie()) });

    expect(issue.erreurs).toEqual([]);
    expect(issue.code).toBe(0);
    expect(issue.commandes, "témoin : git a été interrogé sur l'ascendance").toContain(QUESTION_D_ASCENDANCE);
    expect(issue.messages).toEqual([RIEN_A_ENREGISTRER, A_ENVOYER]);
  });

  it("SC-01b — enregistrement principal non envoyé et branche des images manquante : elle est amorcée, l'enregistrement principal est inchangé", async () => {
    const issue = await jouer({
      reponses: {
        ...tetesDifferentes(reussie()),
        "rev-parse --verify --quiet refs/heads/media": echouee(),
        "ls-remote --exit-code --heads origin media": echouee(2),
      },
    });

    expect(issue.erreurs).toEqual([]);
    expect(issue.code).toBe(0);
    expect(issue.messages).toEqual([RIEN_A_ENREGISTRER, IMAGES_POSEES, `${A_ENVOYER} puis git push origin media`]);
    expect(issue.commandes).toContain(CREATION);
    expect(issue.commandes, "aucun nouvel enregistrement principal").not.toContain(PREMIER);
    expect(issue.commandes).not.toContain(REJEU);
  });

  it.each([
    ["SC-01c — un enregistrement non envoyé, et il en manque un que le dépôt du client a reçu", echouee(1)],
    ["SC-01d — le clone ne connaît pas le dernier enregistrement reçu par le dépôt du client", echouee(128, "fatal: Not a valid commit name\n")],
  ])("%s : arrêt « pas à jour », dépôt non modifié", async (_cas, ascendance) => {
    const issue = await jouer({ reponses: tetesDifferentes(ascendance) });

    expect(issue.commandes, "témoin : git a été interrogé sur l'ascendance").toContain(QUESTION_D_ASCENDANCE);
    expect(issue.code).toBe(1);
    expect(issue.erreurs).toEqual([PAS_A_JOUR]);
    expect(ecritures(issue.commandes)).toEqual([]);
    expect(issue.apres).toEqual(issue.avant);
  });
});
