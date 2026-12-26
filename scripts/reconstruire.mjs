#!/usr/bin/env node
/**
 * Reconstruit le site public depuis le seul dépôt — change 024, ticket 01.
 *
 * C'est la construction ordinaire (`npm run build` : récupération des images
 * publiées, puis `astro build`) dont on ne garde que les pages publiques :
 * `dist/client/` est copié vers `site-reconstruit/` à la racine (ignoré par git).
 * Aucun compte, aucune clé, aucune connexion à la plateforme ; pas de rendu à part.
 *
 * Si la construction refuse (image posée sans octets, par exemple), la commande
 * sort en code non nul avec la cause de la construction, et aucun
 * `site-reconstruit/` ne subsiste, pas même celui d'une passe précédente.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';

const SORTIE = 'site-reconstruit';
const PAGES_PUBLIQUES = 'dist/client';

function arreter(message) {
  rmSync(SORTIE, { recursive: true, force: true });
  globalThis.console.error(`✘ reconstruction : ${message}`);
  globalThis.process.exit(1);
}

// Une passe précédente ne doit jamais survivre à un refus.
rmSync(SORTIE, { recursive: true, force: true });
rmSync('dist', { recursive: true, force: true });

// Dans un conteneur sans réglage, `localhost` désigne d'abord l'adresse IPv6 : la construction écoute sur
// `::1` mais s'appelle en `127.0.0.1`. La préférence IPv4 est posée ici, à la construction seule, en
// gardant les réglages de Node déjà posés par celui qui lance la commande.
const PREFERENCE_IPV4 = '--dns-result-order=ipv4first';
const reglagesPoses = globalThis.process.env.NODE_OPTIONS ?? '';
const environnement = {
  ...globalThis.process.env,
  NODE_OPTIONS: reglagesPoses.includes(PREFERENCE_IPV4) ? reglagesPoses : `${reglagesPoses} ${PREFERENCE_IPV4}`.trim(),
};

const construction = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', env: environnement });
if (construction.status !== 0) {
  arreter('la construction du site a été refusée ; voir la cause ci-dessus. Aucun site n’a été produit.');
}
if (!existsSync(PAGES_PUBLIQUES)) arreter(`la construction n’a produit aucun dossier ${PAGES_PUBLIQUES}.`);

cpSync(PAGES_PUBLIQUES, SORTIE, { recursive: true });
globalThis.console.log(`✔ site reconstruit dans ${SORTIE}/`);
