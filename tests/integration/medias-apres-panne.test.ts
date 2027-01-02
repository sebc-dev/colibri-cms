/**
 * Une panne passagère de la base n'est pas retenue par le magasin des médias.
 *
 * Le magasin garde en mémoire la préparation de ses tables, une fois par processus. Ce fichier
 * l'importe directement et seul : la panne doit toucher son tout premier accès, ce que le worker
 * compilé, partagé par les tests, ne permet pas de choisir. La base est la vraie D1 locale.
 */
import { env } from 'cloudflare:workers';
import { it, expect } from 'vitest';
import { obtenirMediaBrouillon, persisterMediaBrouillon, type DB } from '../../src/platform/medias/magasin.ts';

const OCTETS = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

it('après une panne au premier accès, la base rétablie, une image se garde et se relit, et les tables ne sont préparées qu’une fois', async () => {
  const base = (env as unknown as { DB: DB }).DB;
  const enPanne: DB = {
    prepare() {
      throw new Error('base injoignable');
    },
  };
  let preparations = 0;
  const retablie: DB = {
    prepare(requete) {
      if (requete.includes('create table if not exists medias_brouillon')) preparations += 1;
      return base.prepare(requete);
    },
  };

  await expect(obtenirMediaBrouillon(enPanne, 'image-absente')).rejects.toThrow('base injoignable');

  // La base répond de nouveau : deux lectures simultanées partagent la préparation.
  expect(
    await Promise.all([obtenirMediaBrouillon(retablie, 'image-absente'), obtenirMediaBrouillon(retablie, 'image-absente')]),
  ).toEqual([null, null]);
  const garde = await persisterMediaBrouillon(
    retablie,
    { nomOrigine: 'gateau.png', format: 'png', dimensions: { largeur: 640, hauteur: 480 }, octets: OCTETS },
    1_800_000_000_000,
  );
  if (!garde.persiste) throw new Error(`image refusée : ${garde.motif}`);
  expect(await obtenirMediaBrouillon(retablie, garde.id)).toEqual({ format: 'png', octets: OCTETS });
  expect(preparations).toBe(1);
});
