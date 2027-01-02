/**
 * Une panne passagère de la base n'est pas retenue par le magasin de connexion.
 *
 * Le magasin garde en mémoire la préparation de la table des sessions, une fois par processus. Ce
 * fichier l'importe directement et seul : la panne doit toucher la toute première préparation, ce
 * que le worker compilé, partagé par les tests, ne permet pas de choisir. La base est la vraie D1
 * locale ; seule la création de la table est interceptée, parce que l'ouverture lit d'abord le code.
 */
import { env } from 'cloudflare:workers';
import { it, expect } from 'vitest';
import { ecrireCodeSiPlafondNonAtteint, ouvrirSessionSiCodeValide, type DB } from '../../src/platform/auth/magasin.ts';
import migrationCodes from '../../migrations/0002_adresses_autorisees_et_codes_connexion.sql?raw';

const MAINTENANT = 1_800_000_000_000;

function estCreationDesSessions(requete: string): boolean {
  return requete.startsWith('create table if not exists sessions');
}

async function appliquerMigration(base: DB): Promise<void> {
  const sansCommentaires = migrationCodes.replace(/--.*/g, '');
  for (const requete of sansCommentaires.split(';').map((r) => r.trim()).filter(Boolean)) {
    await base.prepare(requete).bind().run();
  }
}

async function demanderCode(base: DB, appareil: string): Promise<string> {
  const code = await ecrireCodeSiPlafondNonAtteint(base, appareil, MAINTENANT);
  if (code === null) throw new Error('plafond atteint : le test ne peut pas demander de code');
  return code;
}

it('après une panne pendant la préparation des sessions, la base rétablie, un code ouvre la session, et la table n’est préparée qu’une fois', async () => {
  const base = (env as unknown as { DB: DB }).DB;
  await appliquerMigration(base);
  const enPanne: DB = {
    prepare(requete) {
      const instruction = base.prepare(requete);
      if (!estCreationDesSessions(requete)) return instruction;
      const echouer = () => Promise.reject(new Error('base injoignable'));
      return { bind: () => ({ run: echouer, all: echouer }), all: echouer };
    },
  };
  let preparations = 0;
  const retablie: DB = {
    prepare(requete) {
      if (estCreationDesSessions(requete)) preparations += 1;
      return base.prepare(requete);
    },
  };
  const codePerdu = await demanderCode(base, 'appareil-0');
  const codes = [
    { appareil: 'appareil-1', code: await demanderCode(base, 'appareil-1') },
    { appareil: 'appareil-2', code: await demanderCode(base, 'appareil-2') },
  ];
  const dernier = await demanderCode(base, 'appareil-3');

  await expect(ouvrirSessionSiCodeValide(enPanne, 'appareil-0', codePerdu, MAINTENANT)).rejects.toThrow('base injoignable');

  // La base répond de nouveau : deux ouvertures simultanées partagent la préparation, la suivante n'en refait pas.
  const ouvertures = await Promise.all(
    codes.map(({ appareil, code }) => ouvrirSessionSiCodeValide(retablie, appareil, code, MAINTENANT)),
  );
  expect(ouvertures.map((ouverture) => ouverture.reussi)).toEqual([true, true]);
  expect((await ouvrirSessionSiCodeValide(retablie, 'appareil-3', dernier, MAINTENANT)).reussi).toBe(true);
  expect(preparations).toBe(1);
});
