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

## Prochaine étape
J'allais faire trancher par l'humain, pour chaque défaut, entre corriger le produit et ajuster le
texte : pour le premier, une phrase dans `RECONSTRUIRE.md` ou un réglage de la construction ; pour le
second, élaguer de `_astro/` ce qu'aucune page publique ne référence, ou resserrer l'exigence du
change sur « aucune page de l'administration ».

## Écarté
- Corriger pendant l'épreuve — le ticket 05 demandait de consigner l'écart tel quel.
