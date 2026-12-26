# Épreuve de réversibilité sur l'instance témoin (CT-54)

Portée : 024-reconstruire-le-site-sans-le-cms · ticket 05
Ouvert le 2026-12-25 · Actualisé le 2026-12-25 · branche `main` · HEAD `10cf37b`

## Objectif
Jouer l'épreuve du § 54 du cahier de recette sur l'instance témoin, en session avec l'humain, et
consigner les verdicts de CT-54.1 à CT-54.7.

## Contexte à charger
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/tickets/05-l-epreuve-de-reversibilite-est-jouee-sur-l-instance-temoin.md` — les six critères à constater (72 l.)
à lire      `docs/RECONSTRUIRE.md` — la procédure à suivre à la lettre (79 l.)
à extraire  `docs/cahier-de-test.md` › `## 54.` — les sept cas et le préambule, 1271 l. au total
à extraire  `docs/livraison.md` › `## Passer à une nouvelle version` — le geste du passage de l'instance témoin
à situer    `~/projets/colibri-temoin/` — preuves de l'instance témoin ; la sortie datée de l'épreuve ira à côté

## Acquis
- J'ai décidé avec l'humain de monter le numéro de version avant d'étiqueter : l'épreuve part de `v0.3.0`.
- La recette a reçu cette version par `depot` puis envoi ; j'y ai joué quatre publications réelles, dont une image.
- Mon poste n'était plus connecté à `wrangler` : je me suis connecté à l'administration par le code reçu par e-mail, lu par Gmail.
- L'écran Publier efface toute image que plus rien ne pose. J'ai appris à lire sa liste avant de confirmer.

## Prochaine étape
J'attendais deux gestes de l'humain : faire passer `lafamilletartempion.fr` à `v0.3.0`, puis ouvrir
un accès en lecture seule au dépôt témoin. Ensuite j'allais jouer CT-54.1 dans un environnement neuf.

## Écarté
- Relancer `/scd-spec-dev:run` sur le ticket 05 — il ne reste aucun code à écrire, seulement un constat.
- Étiqueter `main` sans monter le numéro — la version livrée aurait déclaré 0.2.0.
- Rendre à l'image de la page Contact de la recette son identité `media-fixture-equipe` — il faudrait vider la base et reposer le site factice, ce qui demande `wrangler`.
- `recette.mjs session` et `recette.mjs sql` — ils exigent la connexion `wrangler` que je n'avais plus.

## Issue
Épreuve jouée le 2026-12-25 : six cas OK ; CT-54.1 refusé dans un premier environnement (conteneur
Docker par défaut, où `localhost` désigne d'abord l'adresse IPv6), OK dans un second. Deux écarts
consignés au § 54, dont l'accès ouvert en écriture et non en lecture seule. Les deux défauts du produit
relevés sont repris par `docs/chantiers/en-attente/2026-12-26-suites-epreuve-de-reversibilite.md`.
L'instance témoin est passée à `v0.3.2` et non `v0.3.0` : le contrôle de livraison refusait un test
qui portait le nom de l'intégrateur (#437, #438, #439). Verdicts reportés au § 54 du cahier ; sortie
datée dans `~/projets/colibri-temoin/epreuve-reversibilite-2026-12-25/`.
