/**
 * Issue #500 — les gestes `base` et `semer` sur un dossier dont `instance.json` ne se lit pas : le message est
 * celui de `controler`, dit une seule fois, et aucune commande n'est lancée. Tout est doublé ; le vrai disque
 * est joué par `scripts/batir-site-jetable.mjs`.
 */
import { describe, it, expect } from "vitest";

type Principal = (
  argv: string[],
  acces: Record<string, unknown>,
  sortie: { log: (m: string) => void; error: (m: string) => void },
) => Promise<number>;

async function jouer(argv: string[], erreur: Error) {
  const { principal } = (await import("../../scripts/livraison.mjs")) as unknown as { principal: Principal };
  const dit: string[] = [];
  const erreurs: string[] = [];
  const lancees: string[] = [];
  const code = await principal(
    argv,
    {
      lire: () => Promise.reject(erreur),
      executer: (commande: string) => {
        lancees.push(commande);
        return Promise.resolve({ code: 0, stdout: "[]", stderr: "" });
      },
    },
    { log: (m) => dit.push(m), error: (m) => erreurs.push(m) },
  );
  return { code, dit, erreurs, lancees };
}

const erreurDuDisque = (code: string) => Object.assign(new Error(`${code}: lecture impossible`), { code });

describe.each([
  ["base", ["base", "clients/depot"]],
  ["semer", ["semer", "clients/depot", "a@exemple.fr"]],
])("le geste %s — un dossier dont instance.json ne se lit pas", (_geste, argv) => {
  it.each([
    ["absent", "ENOENT", "fichier introuvable"],
    ["interdit en lecture", "EACCES", "droit de lecture refusé"],
    ["un dossier de ce nom", "EISDIR", "c'est un dossier"],
    ["un fichier désigné à la place du dossier", "ENOTDIR", "le chemin désigné n'est pas un dossier"],
    ["une autre erreur du disque", "EIO", "EIO: lecture impossible"],
  ])("%s : le fichier attendu et la raison sont dits, code 1, rien de lancé", async (_cas, code, raison) => {
    expect(await jouer(argv, erreurDuDisque(code))).toEqual({
      code: 1,
      dit: [],
      erreurs: [`Le fichier « instance.json » attendu dans « clients/depot » n'a pas pu être lu (${raison}). Rien n'a été écrit.`],
      lancees: [],
    });
  });

  it("une erreur qui ne vient pas du disque n'est pas maquillée en fichier illisible", async () => {
    const defaut = new TypeError("défaut de l'outil");
    await expect(jouer(argv, defaut)).rejects.toBe(defaut);
  });
});
