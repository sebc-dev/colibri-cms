/**
 * Ticket 05 (023-nouvelle-version-sur-instance-existante) — le contrôle refuse
 * une mise à niveau de la base qui retire, renomme ou efface (ADR-0037, I20).
 * La fonction pure reçoit le nom du fichier et son texte, et rend la liste des
 * refus { fichier, instruction }, vide si rien n'est à refuser.
 */
import { describe, it, expect } from "vitest";
import {
  controlerUneMiseANiveau,
  DERNIERE_MISE_A_NIVEAU_LIVREE,
} from "../../src/core/mises-a-niveau/controle.ts";

const FICHIER = "0018_ajout.sql";

function instructions(refus: { instruction: string }[]): string[] {
  return refus.map((r) => r.instruction);
}

describe("contrôle des mises à niveau", () => {
  it("SC-05a — le retrait d'une table ou d'une colonne est refusé, fichier et instruction nommés", () => {
    const table = controlerUneMiseANiveau(FICHIER, "drop table demandes;");
    expect(table).toHaveLength(1);
    expect(table[0]?.fichier).toBe(FICHIER);
    expect(table[0]?.instruction.toLowerCase()).toContain("drop table");

    const colonne = controlerUneMiseANiveau(FICHIER, "alter table demandes drop column suite;");
    expect(colonne).toHaveLength(1);
    expect(colonne[0]?.fichier).toBe(FICHIER);
    expect(colonne[0]?.instruction.toLowerCase()).toContain("drop column");
  });

  it("SC-05a — le retrait d'une colonne écrit sans le mot COLUMN est refusé", () => {
    const refus = controlerUneMiseANiveau(FICHIER, "alter table demandes drop suite;");
    expect(refus).toHaveLength(1);
    expect(refus[0]?.fichier).toBe(FICHIER);
    expect(refus[0]?.instruction.toLowerCase()).toContain("drop suite");
  });

  it("SC-05a — casse mêlée et instruction sur plusieurs lignes sont refusées", () => {
    expect(controlerUneMiseANiveau(FICHIER, "DrOp   TaBlE demandes;")).toHaveLength(1);
    expect(controlerUneMiseANiveau(FICHIER, "alter table demandes\n  drop\n  column suite;")).toHaveLength(1);
  });

  it("SC-05a — un mot proscrit dans un commentaire ou une chaîne ne fait pas refuser", () => {
    const texte = [
      "-- on ne fait pas de drop table ici",
      "/* drop column interdit, delete from aussi */",
      "insert into reglages (cle, valeur) values ('note', 'drop table; rename to; delete from x');",
    ].join("\n");
    expect(controlerUneMiseANiveau(FICHIER, texte)).toEqual([]);
  });

  it("SC-05b — le renommage d'une table ou d'une colonne est refusé, fichier et instruction nommés", () => {
    const table = controlerUneMiseANiveau(FICHIER, "alter table demandes rename to requetes;");
    expect(table).toHaveLength(1);
    expect(table[0]?.fichier).toBe(FICHIER);
    expect(table[0]?.instruction.toLowerCase()).toContain("rename");

    const colonne = controlerUneMiseANiveau(FICHIER, "ALTER TABLE demandes RENAME COLUMN suite TO etape;");
    expect(colonne).toHaveLength(1);
    expect(colonne[0]?.fichier).toBe(FICHIER);
    expect(colonne[0]?.instruction.toLowerCase()).toContain("rename");
  });

  it("SC-05c — l'effacement de lignes est refusé, fichier et instruction nommés", () => {
    const refus = controlerUneMiseANiveau(FICHIER, "delete from demandes where id = 1;");
    expect(refus).toHaveLength(1);
    expect(refus[0]?.fichier).toBe(FICHIER);
    expect(refus[0]?.instruction.toLowerCase()).toContain("delete from");
    expect(controlerUneMiseANiveau(FICHIER, "Delete\n  From demandes;")).toHaveLength(1);
  });

  it("SC-05d — une colonne obligatoire sans valeur par défaut est refusée, fichier et colonne nommés", () => {
    const refus = controlerUneMiseANiveau(FICHIER, "alter table demandes add column suite text not null;");
    expect(refus).toHaveLength(1);
    expect(refus[0]?.fichier).toBe(FICHIER);
    expect(refus[0]?.instruction).toContain("suite");
    expect(controlerUneMiseANiveau(FICHIER, "ALTER TABLE demandes ADD COLUMN\n  suite TEXT NOT NULL;")).toHaveLength(1);
  });

  it("SC-05e — une table, un index, une colonne facultative ou dotée d'un défaut ne sont pas refusés", () => {
    const texte = [
      "create table if not exists notes (id integer primary key, texte text not null);",
      "create index if not exists idx_notes on notes (texte);",
      "alter table demandes add column suite text;",
      "alter table demandes add column etat text not null default 'nouvelle';",
      "ALTER TABLE demandes ADD COLUMN\n  rang integer NOT NULL DEFAULT 0;",
      "update demandes set etat = 'nouvelle' where etat is null;",
    ].join("\n");
    expect(controlerUneMiseANiveau(FICHIER, texte)).toEqual([]);
  });

  it("SC-05e — plusieurs fautes dans un même fichier sont toutes rendues", () => {
    const refus = controlerUneMiseANiveau(FICHIER, "drop table a;\ndelete from b;\nalter table c add column d text not null;");
    expect(refus).toHaveLength(3);
    expect(instructions(refus)).toHaveLength(3);
  });

  it("SC-05f — les mises à niveau de la première version livrée ne sont pas jugées", () => {
    expect(DERNIERE_MISE_A_NIVEAU_LIVREE).toBe(17);
    const faute = "drop table demandes;";
    expect(controlerUneMiseANiveau("0001_amorce.sql", faute)).toEqual([]);
    expect(controlerUneMiseANiveau("0012_seuil_par_origine.sql", "alter table a rename to b;")).toEqual([]);
  });

  it("SC-05f — le fichier au numéro du seuil n'est pas jugé, celui juste au-dessus l'est", () => {
    const faute = "drop table demandes;";
    expect(controlerUneMiseANiveau("0017_remplacement_adresse.sql", faute)).toEqual([]);
    expect(controlerUneMiseANiveau("0018_suite.sql", faute)).toHaveLength(1);
  });
});
