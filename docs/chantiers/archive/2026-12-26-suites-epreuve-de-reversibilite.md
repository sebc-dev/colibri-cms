# Suites de l'épreuve de réversibilité : deux défauts relevés sur le site reconstruit

Portée : hors-cycle
Ouvert le 2026-12-26 · Actualisé le 2026-12-26 · branche `main` · HEAD `757aa64`

## Objectif
Décider de la suite de deux défauts que l'épreuve du § 54 a consignés sans les corriger, avant
l'archivage du change 024.

## Contexte à charger
à extraire  `docs/cahier-de-test.md` › `## 54.` — les deux écarts et le constat, tels que consignés
à lire      `docs/RECONSTRUIRE.md` — la procédure, qui ne dit rien d'un conteneur (79 l.)
à extraire  `openspec/changes/024-reconstruire-le-site-sans-le-cms/specs/reconstruction-du-site/spec.md` › `MUST NOT porter l'administration` — l'exigence que le second défaut touche
à situer    `scripts/reconstruire.mjs` — la commande qui produit `site-reconstruit/`
à situer    `~/projets/colibri-temoin/epreuve-reversibilite-2026-12-25/` — preuves : `ct-54.1-diagnostic.txt`, `ct-54.1-sortie-essai-2.txt`

## Acquis
- Dans un conteneur `node:22-bookworm` lancé par Docker 29.10.1 sans réglage, `npm run reconstruire`
  était refusé : `fetch failed … connect ECONNREFUSED 127.0.0.1:<port>`. `localhost` y désignait
  d'abord `::1`, et `@astrojs/cloudflare` 14.3.0 ouvrait son serveur local sur `localhost`.
- Un programme Node sans rapport avec le produit échouait de la même façon dans ce conteneur.
- La même image lancée avec `--sysctl net.ipv6.conf.all.disable_ipv6=1` reconstruisait le site.
- `site-reconstruit/_astro/` gardait des fichiers de script de l'administration (`MontageEcranPublier`,
  `MontageEcranDemande`, `MontageEcranFormulaire`, `NouveauCodeDeSecours`…) ; `/admin` et
  `/api/public/demandes` répondaient 404, aucune page d'administration n'était produite.
- Rejoué le 2026-12-26 avec un programme Node de dix lignes dans la même image : refusé sans
  réglage, abouti avec `NODE_OPTIONS=--dns-result-order=ipv4first`.
- Le site en ligne sert déjà ces fichiers de script sans connexion (`/_astro/MontageEcranPublier…js`
  répond 200 sur le serveur de recette).
- Tranché par l'humain le 2026-12-26 : pour le premier défaut, un réglage dans la commande
  (ticket 06 du change 024) ; pour le second, l'exigence resserrée sur « aucune page de
  l'administration », sans élagage.

## Prochaine étape
J'allais faire jouer le ticket 06 du change 024, dont la preuve est le rejeu complet de la
reconstruction dans un conteneur lancé sans réglage, puis fermer cette fiche.

## Écarté
- Corriger pendant l'épreuve — le ticket 05 demandait de consigner l'écart tel quel.
- Une phrase dans `RECONSTRUIRE.md` pour le premier défaut — le tiers aurait dû reconnaître la panne
  à un message qui ne nomme ni Docker ni IPv6.
- Élaguer `_astro/` pour le second — suivre les imports entre scripts risquait de casser le
  formulaire public, pour des fichiers déjà publics sur le site en ligne.

## Issue
Les deux défauts sont traités, le 2026-12-26.
- Refus dans un conteneur Docker lancé sans réglage : corrigé par le ticket 06 du change 024
  (PR #442). `scripts/reconstruire.mjs` fait préférer l'adresse IPv4 de `localhost` à la
  construction ; deux tests gardent ce réglage. Le rejeu complet en conteneur est consigné au § 54
  du cahier : refusé avec la commande d'avant, abouti avec la commande corrigée.
- Fichiers de script de l'administration dans `site-reconstruit/_astro/` : l'exigence du change 024
  est resserrée sur « aucune page de l'administration » (PR #441). Rien n'est élagué.
Reste hors de cette fiche : l'archivage du change 024.
