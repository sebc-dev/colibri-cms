/**
 * Ticket 06 (020-deploiement-instance-client) — la logique décidable de la
 * préparation du dépôt du client : ce qui n'y entre jamais, premier remplissage
 * ou rejeu, et le choix des images que le contenu de départ désigne.
 */
import { describe, it, expect } from "vitest";
import {
  EXCLUSIONS_DU_DEPOT,
  IDENTITE_DE_LIVRAISON,
  choisirLesImages,
  decider,
  direLEtatDuDepot,
  estExclu,
  identiteDeLaFiche,
  jugerLaTeteDeLOrigine,
  lireLeNomDeVersion,
  neutraliserPourUnMessage,
  specificationsDExclusion,
} from "../../src/platform/instance/depot-du-client.ts";

describe("ce qui n'entre jamais dans le dépôt du client", () => {
  it("SC-06c — l'automatisation de la forge est exclue, à la racine comme en profondeur", () => {
    expect(estExclu(".github")).toBe(true);
    expect(estExclu(".github/workflows/ci.yml")).toBe(true);
    expect(estExclu("./.github/workflows/ci.yml")).toBe(true);
  });

  it("SC-06d — l'outillage de recette et les documents de travail de l'intégrateur sont exclus", () => {
    for (const chemin of [".claude/skills/recette/SKILL.md", "recette/cahier.md", "openspec/changes/x.md", "docs/adr/0001.md", "CLAUDE.md"]) {
      expect(estExclu(chemin), chemin).toBe(true);
    }
  });

  it("SC-06a — les fichiers du produit, dont celui d'instance et le contenu, ne sont pas exclus", () => {
    for (const chemin of ["package.json", "instance.json", "src/core/x.ts", "content/pages/accueil/page.json", "scripts/livraison.mjs"]) {
      expect(estExclu(chemin), chemin).toBe(false);
    }
  });

  it("SC-06d — un chemin qui ne fait que commencer par un nom exclu n'est pas exclu (borne)", () => {
    expect(estExclu("docs-publics/a.md")).toBe(false);
    expect(estExclu("CLAUDE.md.bak")).toBe(false);
    expect(estExclu("recettes.json")).toBe(false);
  });

  it("SC-06c — chaque exclusion devient un pathspec d'exclusion de l'extraction", () => {
    expect(specificationsDExclusion()).toEqual(EXCLUSIONS_DU_DEPOT.map((exclu) => `:(exclude)${exclu}`));
    expect(specificationsDExclusion()).toContain(":(exclude).github");
  });
});

describe("premier remplissage ou rejeu", () => {
  it("SC-06a — un dépôt vide reçoit le contenu de départ et la branche des images", () => {
    expect(decider({ aDejaUnCommit: false, brancheDesImagesPosee: false })).toEqual({ contenu: "depart", images: "amorcer" });
  });

  it("SC-06e — un dépôt déjà préparé garde son contenu et sa branche des images", () => {
    expect(decider({ aDejaUnCommit: true, brancheDesImagesPosee: true })).toEqual({ contenu: "garder", images: "laisser" });
  });

  it("SC-06e — le contenu et la branche des images se décident séparément", () => {
    expect(decider({ aDejaUnCommit: true, brancheDesImagesPosee: false })).toEqual({ contenu: "garder", images: "amorcer" });
    expect(decider({ aDejaUnCommit: false, brancheDesImagesPosee: true })).toEqual({ contenu: "depart", images: "laisser" });
  });
});

describe("les images que le contenu de départ désigne", () => {
  const source = ["medias/a.png", "medias/b.webp", "medias/c.jpeg", "medias/variantes/a-300.webp", "medias/d.svg"];

  it("SC-06b — chaque image désignée est reprise, quelle que soit son extension reconnue", () => {
    expect(choisirLesImages(["a", "b", "c"], source)).toEqual({
      retenues: ["medias/a.png", "medias/b.webp", "medias/c.jpeg"],
      manquantes: [],
    });
  });

  it("SC-06b — une image désignée une seule fois est reprise une seule fois", () => {
    expect(choisirLesImages(["a", "a"], source).retenues).toEqual(["medias/a.png"]);
  });

  it("SC-06b — une image désignée sans octets est signalée, et les variantes ne sont jamais reprises", () => {
    const resultat = choisirLesImages(["a-300", "d", "absente"], source);
    expect(resultat.retenues).toEqual([]);
    expect(resultat.manquantes).toEqual(["a-300", "d", "absente"]);
  });

  it("SC-06b — un contenu de départ sans image ne retient rien", () => {
    expect(choisirLesImages([], source)).toEqual({ retenues: [], manquantes: [] });
  });

  it("SC-06b — l'identité d'une fiche se lit sur son texte", () => {
    expect(identiteDeLaFiche('{"id":"media-hero"}')).toBe("media-hero");
  });

  it("SC-06b — une fiche illisible ou sans identité n'en porte aucune", () => {
    for (const texte of ["pas du json", "null", "[]", '{"id":""}', '{"id":"  "}', '{"id":3}', "{}"]) {
      expect(identiteDeLaFiche(texte), texte).toBeNull();
    }
  });
});

describe("l'identité neutre de la livraison", () => {
  it("SC-05a — l'adresse de l'identité neutre ne désigne personne : domaine réservé .invalid", () => {
    expect(IDENTITE_DE_LIVRAISON.adresse.endsWith(".invalid")).toBe(true);
    expect(IDENTITE_DE_LIVRAISON.nom).not.toBe("");
  });
});

describe("le geste depot — l'option --instance sans valeur (change 023, ticket 02)", () => {
  it.each([
    ["en fin d'arguments", ["depot", "/depot", "--version", "v1", "--instance"]],
    ["suivie d'une autre option", ["depot", "/depot", "--instance", "--version", "v1"]],
  ])("--instance %s est refusée par l'usage, avant toute commande", async (_cas, argv) => {
    const { principal } = (await import("../../scripts/livraison.mjs")) as {
      principal: (
        argv: string[],
        acces: Record<string, unknown>,
        sortie: { log: (m: string) => void; error: (m: string) => void },
      ) => Promise<number>;
    };
    const lancees: string[] = [];
    const erreurs: string[] = [];
    const executer = (commande: string) => {
      lancees.push(commande);
      return Promise.resolve({ code: 0, stdout: "", stderr: "" });
    };

    const code = await principal(argv, { executer }, { log: () => undefined, error: (m: string) => erreurs.push(m) });

    expect(code).toBe(2);
    expect(erreurs.join("\n")).toContain("usage");
    expect(lancees).toHaveLength(0);
  });
});

describe("le nom de version lu dans le dépôt (change 023, ticket 03)", () => {
  it("SC-03c — un nom en forme d'étiquette est rendu sans son retour à la ligne final", () => {
    expect(lireLeNomDeVersion("v-jetable\n")).toBe("v-jetable");
    expect(lireLeNomDeVersion("v1.2.3\r\n")).toBe("v1.2.3");
    expect(lireLeNomDeVersion("v1.2.3")).toBe("v1.2.3");
  });

  it("SC-03c — un nom de 64 caractères est admis, un nom de 65 ne l'est pas", () => {
    const limite = `v${"a".repeat(63)}`;
    expect(lireLeNomDeVersion(limite)).toBe(limite);
    expect(lireLeNomDeVersion(`${limite}a`)).toBeNull();
  });

  it.each([
    ["vide", ""],
    ["une ligne vide", "\n"],
    ["une option de commande", "--upload-pack=x"],
    ["un tiret en tête", "-v1"],
    ["une espace", "v 1"],
    ["un point-virgule", "v1;x"],
    ["deux lignes", "v1\nv2"],
    ["deux retours à la ligne finaux", "v1\n\n"],
    ["un caractère de contrôle", "v1\u001b"],
  ])("SC-03d — un texte qui n'a pas la forme d'une étiquette (%s) n'est pas un nom de version", (_cas, texte) => {
    expect(lireLeNomDeVersion(texte)).toBeNull();
  });

  it("SC-03d — un contenu non maîtrisé perd ses caractères de contrôle avant d'entrer dans un message", () => {
    expect(neutraliserPourUnMessage("\u001b[2J")).toBe("?[2J");
    expect(neutraliserPourUnMessage("a\u007fb")).toBe("a?b");
    expect(neutraliserPourUnMessage("\u0085")).toBe("?");
    expect(neutraliserPourUnMessage("a\u2028b\u2029c")).toBe("a?b?c");
    expect(neutraliserPourUnMessage("v1\nfaux message")).toBe("v1?faux message");
  });

  it("SC-03d — un contenu de 64 caractères est rendu tel quel, un contenu plus long est coupé à 64 et marqué", () => {
    const juste = "a".repeat(64);
    expect(neutraliserPourUnMessage(juste)).toBe(juste);
    expect(neutraliserPourUnMessage("a".repeat(70))).toBe(`${juste}…`);
  });
});

describe("la réponse du dépôt du client sur sa branche principale (change 023, ticket 04)", () => {
  const SHA = "0123456789abcdef0123456789abcdef01234567";
  const AUTRE = "fedcba9876543210fedcba9876543210fedcba98";

  it("SC-04a — le même enregistrement que celui du clone : le clone est à jour", () => {
    expect(jugerLaTeteDeLOrigine(`${SHA}\trefs/heads/main\n`, SHA)).toEqual({ etat: "identique" });
  });

  it("SC-04a — un autre enregistrement que celui du clone : le clone est en retard, l'enregistrement est rendu", () => {
    expect(jugerLaTeteDeLOrigine(`${SHA}\trefs/heads/main\n`, AUTRE)).toEqual({ etat: "en-retard", enregistrement: SHA });
  });

  it("SC-04a — parmi plusieurs lignes, c'est celle de la branche principale qui est jugée", () => {
    const sortie = `${AUTRE}\trefs/heads/media\n${SHA}\trefs/heads/main\n`;
    expect(jugerLaTeteDeLOrigine(sortie, SHA)).toEqual({ etat: "identique" });
    expect(jugerLaTeteDeLOrigine(sortie, AUTRE)).toEqual({ etat: "en-retard", enregistrement: SHA });
  });

  it.each([
    ["vide", ""],
    ["des espaces et des retours à la ligne", " \n\n  \n"],
  ])("SC-04a — une réponse %s : le dépôt du client n'a pas de branche principale", (_cas, sortie) => {
    expect(jugerLaTeteDeLOrigine(sortie, SHA)).toEqual({ etat: "absente" });
  });

  it.each([
    ["un enregistrement tronqué", `${SHA.slice(0, 39)}\trefs/heads/main\n`],
    ["un enregistrement en majuscules", `${SHA.toUpperCase()}\trefs/heads/main\n`],
    ["un texte libre", "fatal: unable to access\n"],
    ["une autre branche seulement", `${SHA}\trefs/heads/media\n`],
  ])("SC-04b — une réponse sans forme d'enregistrement (%s) n'est jamais prise pour à jour", (_cas, sortie) => {
    expect(jugerLaTeteDeLOrigine(sortie, SHA)).toBeNull();
    expect(jugerLaTeteDeLOrigine(sortie, "")).toBeNull();
  });
});

describe("la commande de remise en état se colle telle quelle dans un terminal (change 026, ticket 03)", () => {
  const CHEMINS: [string, string, string][] = [
    ["sans surprise : laissé nu", "/home/client_1/site-2.0", "/home/client_1/site-2.0"],
    ["à espace : entre apostrophes", "/home/client/mon site", "'/home/client/mon site'"],
    ["à apostrophe : l'apostrophe est échappée", "/home/client/l'atelier", String.raw`'/home/client/l'\''atelier'`],
    ["à caractères du shell : rien n'y est interprété", "/home/$HOME/`x`;y", "'/home/$HOME/`x`;y'"],
  ];

  it.each(CHEMINS)("SC-03d — un chemin %s", (_cas, cible, ecrit) => {
    expect(direLEtatDuDepot({ etat: "reste-modifie", cible, aDejaUnCommit: true })).toBe(
      `Le dépôt est resté modifié. Pour le remettre dans son état d'avant, lancez : git -C ${ecrit} reset --hard HEAD && git -C ${ecrit} clean -fd`,
    );
    expect(direLEtatDuDepot({ etat: "reste-modifie", cible, aDejaUnCommit: false })).toBe(
      `Le dépôt est resté modifié. Pour le remettre dans son état d'avant, lancez : git -C ${ecrit} read-tree --empty && git -C ${ecrit} clean -ffdx`,
    );
  });
});
