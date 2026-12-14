/**
 * Ticket 05 (023-nouvelle-version-sur-instance-existante) — le contrôle est
 * joué sur les mises à niveau du produit, lues en texte (ADR-0014) : il n'en
 * refuse aucune aujourd'hui et rougira à la première mise à niveau fautive.
 */
import { describe, it, expect } from "vitest";
import { controlerUneMiseANiveau } from "../../src/core/mises-a-niveau/controle.ts";

const migrations = import.meta.glob("../../migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("mises à niveau du produit", () => {
  it("SC-05g — le contrôle joué sur les mises à niveau du produit ne refuse rien", () => {
    const chemins = Object.keys(migrations);
    expect(chemins.length).toBeGreaterThanOrEqual(17);
    const refus = chemins.flatMap((chemin) =>
      controlerUneMiseANiveau(chemin.split("/").pop() ?? chemin, migrations[chemin] ?? ""),
    );
    expect(refus).toEqual([]);
  });
});
