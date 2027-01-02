/**
 * Ticket 01 du change 032, SC-01m — Une panne passagère de la base ne condamne pas le geste.
 *
 * L'adaptateur de session garde en mémoire la préparation de sa table, une fois par processus. Ce
 * fichier l'importe directement et seul : la panne doit toucher son tout premier accès, ce que le
 * worker compilé, partagé par les tests, ne permet pas de choisir. La base est la vraie D1 locale.
 */
import { env } from 'cloudflare:workers';
import { it, expect } from 'vitest';
import { fermerSession, verifierSession, type DB } from '../../src/platform/session/index.ts';

const JETON = 'session-apres-panne';

it('SC-01m — après une panne au premier accès, la base rétablie, la session se lit et se ferme', async () => {
  const base = (env as unknown as { DB: DB }).DB;
  const requete = new Request('https://example.com/admin/deconnexion', { headers: { cookie: `__Host-session=${JETON}` } });
  const enPanne: DB = {
    prepare() {
      throw new Error('base injoignable');
    },
  };

  await expect(fermerSession(enPanne, requete)).rejects.toThrow('base injoignable');

  // La base répond de nouveau : ce premier appel prépare la table, encore vide.
  expect(await verifierSession(base, requete)).toBeNull();
  await base
    .prepare('insert into sessions (id, identifiant_appareil, creee_le) values (?1, ?2, ?3)')
    .bind(JETON, 'appareil-de-test', Date.now())
    .run();
  expect(await verifierSession(base, requete)).toEqual({ id: JETON });
  await fermerSession(base, requete);
  expect(await verifierSession(base, requete)).toBeNull();
});
