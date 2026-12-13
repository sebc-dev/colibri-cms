/**
 * Ticket 03 (022-durcissement-outil-de-livraison) — le contrôle d'instance ne juge que ce qu'il a lu
 * en entier. Deux fonctions pures : le découpage de la sortie de `git log -z` en enregistrements, et
 * l'analyse du flux de `git cat-file --batch` reçu morceau par morceau. Aucune commande lancée : on
 * fournit les octets, comme git les rendrait.
 */
import { describe, it, expect } from "vitest";
import {
  controlerLesAnciennesVersions,
  controlerLHistorique,
  decouperLHistorique,
  lireLeFluxDesAnciennesVersions,
} from "../../src/platform/instance/controle.ts";

const encodeur = new TextEncoder();
const octets = (texte: string): Uint8Array => encodeur.encode(texte);

function enregistrement(id: string, message = "message\n"): string {
  return [id, "Auteur", "auteur@exemple.test", "Poseur", "poseur@exemple.test", message].join("\0") + "\0";
}

function messages(refus: { champ: string; motif: string }[]): string {
  return refus.map((r) => `${r.champ} ${r.motif}`).join("\n");
}

describe("lecture de l'historique — découpage de la sortie de git log -z", () => {
  it("SC-03a — un enregistrement à champs manquants : le contrôle échoue en disant que l'historique n'a pas pu être contrôlé, et rien n'est jugé", () => {
    const tronque = enregistrement("aaa1111") + ["bbb2222", "Auteur", "auteur@exemple.test"].join("\0") + "\0";
    const lu = decouperLHistorique(tronque);
    expect(lu.refus).toHaveLength(1);
    expect(lu.refus[0]?.champ).toBe("historique");
    expect(lu.refus[0]?.motif).toContain("n’a pas pu être contrôlé");
    // Aucun enregistrement n'est tiré du paquet tronqué, pas même le complet qui le précède.
    expect(lu.enregistrements).toEqual([]);
  });

  it("SC-03a — zéro, un puis plusieurs enregistrements complets sont lus sans refus", () => {
    expect(decouperLHistorique("")).toEqual({ enregistrements: [], refus: [] });
    const un = decouperLHistorique(enregistrement("aaa1111"));
    expect(un.refus).toEqual([]);
    expect(un.enregistrements).toHaveLength(1);
    expect(un.enregistrements[0]).toEqual({
      identifiant: "aaa1111",
      auteurNom: "Auteur",
      auteurAdresse: "auteur@exemple.test",
      poseurNom: "Poseur",
      poseurAdresse: "poseur@exemple.test",
      message: "message\n",
    });
    const trois = decouperLHistorique(enregistrement("aaa1111") + "\n" + enregistrement("bbb2222") + "\n" + enregistrement("ccc3333"));
    expect(trois.refus).toEqual([]);
    expect(trois.enregistrements.map((e) => e.identifiant)).toEqual(["aaa1111", "bbb2222", "ccc3333"]);
  });

  it("SC-03a — message multiligne, vide ou accentué : lu en entier, le NUL final n'est pas un champ", () => {
    const lu = decouperLHistorique(
      enregistrement("aaa1111", "Première ligne\n\nCorps accentué : é à ü\n") + enregistrement("bbb2222", ""),
    );
    expect(lu.refus).toEqual([]);
    expect(lu.enregistrements.map((e) => e.message)).toEqual(["Première ligne\n\nCorps accentué : é à ü\n", ""]);
  });

  it("SC-03a — un nombre de champs qui n'est pas un multiple de six refuse, même s'il dépasse un multiple", () => {
    const sept = enregistrement("aaa1111") + "reste\0";
    const lu = decouperLHistorique(sept);
    expect(lu.enregistrements).toEqual([]);
    expect(messages(lu.refus)).toContain("historique");
  });

  it("SC-03a — aucun enregistrement incomplet n'est jugé : un identifiant désigné dans le paquet tronqué n'est pas lu comme un refus d'enregistrement", () => {
    const lu = decouperLHistorique(["ccc3333", "agence-fictive", "a@exemple.test"].join("\0") + "\0");
    expect(controlerLHistorique(lu.enregistrements, ["agence-fictive"])).toEqual([]);
    expect(lu.refus).toHaveLength(1);
  });
});

/** Flux de `git cat-file --batch` : en-tête `<sha> <type> <taille>\n`, contenu, LF. */
function objet(type: string, contenu: Uint8Array, sha = "0".repeat(40)): Uint8Array {
  const entete = octets(`${sha} ${type} ${String(contenu.length)}\n`);
  const sortie = new Uint8Array(entete.length + contenu.length + 1);
  sortie.set(entete, 0);
  sortie.set(contenu, entete.length);
  sortie[sortie.length - 1] = 0x0a;
  return sortie;
}

function concatener(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const sortie = new Uint8Array(total);
  let i = 0;
  for (const p of parts) {
    sortie.set(p, i);
    i += p.length;
  }
  return sortie;
}

function decouper(flux: Uint8Array, coupures: number[]): Uint8Array[] {
  const bornes = [0, ...coupures, flux.length];
  const morceaux: Uint8Array[] = [];
  for (let i = 0; i + 1 < bornes.length; i++) morceaux.push(flux.slice(bornes[i], bornes[i + 1]));
  return morceaux;
}

const INACHEVEES = "anciennes versions";

describe("lecture des anciennes versions — analyse du flux de git cat-file --batch", () => {
  it("SC-03a — un fichier texte est lu avec son chemin ; une ancienne version portant l'identifiant désigné est jugée comme telle", () => {
    const flux = objet("blob", octets("Réalisé par agence-fictive\n"));
    const lu = lireLeFluxDesAnciennesVersions([flux], ["notes.md"]);
    expect(lu.refus).toEqual([]);
    expect(lu.versions).toEqual([{ chemin: "notes.md", texte: "Réalisé par agence-fictive\n" }]);
    expect(messages(controlerLesAnciennesVersions(lu.versions, ["agence-fictive"]))).toContain("notes.md");
  });

  it("SC-03b — une ancienne version manquante : le contrôle échoue en disant que les anciennes versions n'ont pas pu être contrôlées", () => {
    const flux = concatener(objet("blob", octets("a\n")), octets(`${"1".repeat(40)} missing\n`));
    const lu = lireLeFluxDesAnciennesVersions([flux], ["a.md", "b.md"]);
    expect(lu.refus).toHaveLength(1);
    expect(lu.refus[0]?.champ).toBe(INACHEVEES);
    expect(lu.refus[0]?.motif).toContain("n’ont pas pu être contrôlées");
  });

  it("SC-03b — un en-tête de moins de trois champs est un flux illisible", () => {
    const lu = lireLeFluxDesAnciennesVersions([octets(`${"1".repeat(40)} blob\n`)], ["a.md"]);
    expect(lu.refus).toHaveLength(1);
    expect(lu.refus[0]?.motif).toContain("n’ont pas pu être contrôlées");
  });

  it("SC-03b — un en-tête dont la taille n'est pas un entier positif est un flux illisible", () => {
    const sha = "1".repeat(40);
    for (const flux of [`${sha} blob abc\nxyz\n`, `${sha} blob -1\n\n`, `${sha} blob 1.5\nxy\n`]) {
      const lu = lireLeFluxDesAnciennesVersions([octets(flux)], ["a.md"]);
      expect(lu.refus, flux).toHaveLength(1);
      expect(lu.refus[0]?.champ, flux).toBe(INACHEVEES);
      expect(lu.versions, flux).toEqual([]);
    }
  });

  it("SC-03c — un flux qui s'arrête avant la dernière version attendue échoue, y compris vide", () => {
    const un = objet("blob", octets("a\n"));
    const court = lireLeFluxDesAnciennesVersions([un], ["a.md", "b.md"]);
    expect(court.refus).toHaveLength(1);
    expect(court.refus[0]?.champ).toBe(INACHEVEES);
    const vide = lireLeFluxDesAnciennesVersions([], ["a.md"]);
    expect(vide.refus).toHaveLength(1);
    expect(vide.refus[0]?.champ).toBe(INACHEVEES);
  });

  it("SC-03c — un flux coupé au milieu d'un contenu ou d'un en-tête échoue", () => {
    const flux = concatener(objet("blob", octets("abcdefghij\n")), objet("blob", octets("suite\n")));
    const dansContenu = lireLeFluxDesAnciennesVersions([flux.slice(0, 52)], ["a.md", "b.md"]);
    expect(dansContenu.refus).toHaveLength(1);
    const dansEntete = lireLeFluxDesAnciennesVersions([flux.slice(0, 10)], ["a.md"]);
    expect(dansEntete.refus).toHaveLength(1);
  });

  it("SC-03c — un flux qui s'arrête avant le LF final du dernier objet échoue", () => {
    const flux = objet("blob", octets("a\n"));
    const lu = lireLeFluxDesAnciennesVersions([flux.slice(0, flux.length - 1)], ["a.md"]);
    expect(lu.refus).toHaveLength(1);
  });

  it("SC-03c — un flux vide sans objet attendu n'est pas un refus", () => {
    expect(lireLeFluxDesAnciennesVersions([], [])).toEqual({ versions: [], refus: [] });
  });

  it("SC-03d — une ancienne version binaire puis une ancienne version portant l'identifiant : la seconde est lue sous son chemin, sans décalage", () => {
    const binaire = new Uint8Array([0x89, 0x00, 0xff, 0x00, 0x0a, 0x00, 0xc3]);
    const flux = concatener(objet("blob", binaire), objet("blob", octets("Réalisé par agence-fictive\n")));
    const lu = lireLeFluxDesAnciennesVersions([flux], ["aa-binaire.bin", "zz-notes.md"]);
    expect(lu.refus).toEqual([]);
    expect(lu.versions).toHaveLength(2);
    expect(lu.versions[1]).toEqual({ chemin: "zz-notes.md", texte: "Réalisé par agence-fictive\n" });
    const refus = controlerLesAnciennesVersions(lu.versions, ["agence-fictive"]);
    expect(messages(refus)).toContain("zz-notes.md");
    expect(messages(refus)).toContain("ancienne version");
  });

  it("SC-03d — un contenu qui ressemble à un en-tête n'est pas lu comme un en-tête", () => {
    const faux = octets(`${"2".repeat(40)} blob 3\nxyz\n`);
    const flux = concatener(objet("blob", faux), objet("blob", octets("agence-fictive\n")));
    const lu = lireLeFluxDesAnciennesVersions([flux], ["piege.txt", "suite.md"]);
    expect(lu.refus).toEqual([]);
    expect(lu.versions.map((v) => v.chemin)).toEqual(["piege.txt", "suite.md"]);
    expect(lu.versions[1]?.texte).toBe("agence-fictive\n");
  });

  it("SC-03d — un objet qui n'est pas un fichier est compté sans être rendu : les suivants gardent leur chemin", () => {
    const flux = concatener(objet("tree", octets("arbre")), objet("blob", octets("agence-fictive\n")));
    const lu = lireLeFluxDesAnciennesVersions([flux], ["dossier", "notes.md"]);
    expect(lu.refus).toEqual([]);
    expect(lu.versions).toEqual([{ chemin: "notes.md", texte: "agence-fictive\n" }]);
  });

  it("SC-03d — le découpage en morceaux ne change rien : un seul, octet par octet, au milieu d'un en-tête, d'un contenu, d'un accent", () => {
    const flux = concatener(
      objet("blob", new Uint8Array([0x00, 0x01, 0x0a, 0xff])),
      objet("blob", octets("Réalisé par agence-fictive é\n")),
    );
    const attendu = lireLeFluxDesAnciennesVersions([flux], ["a.bin", "b.md"]);
    expect(attendu.refus).toEqual([]);
    expect(attendu.versions[1]?.texte).toBe("Réalisé par agence-fictive é\n");
    const accent = flux.indexOf(0xc3) + 1;
    const decoupages = [
      [],
      [5],
      [20, 45],
      [flux.length - 1],
      [accent],
      Array.from({ length: flux.length - 1 }, (_, i) => i + 1),
    ];
    for (const coupures of decoupages) {
      expect(lireLeFluxDesAnciennesVersions(decouper(flux, coupures), ["a.bin", "b.md"])).toEqual(attendu);
    }
  });
});
