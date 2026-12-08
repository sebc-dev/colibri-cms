# Suites de l'épreuve de livraison : défauts du produit et archivage du change 020

Portée : 021-correctifs-outil-de-livraison
Ouvert le 2026-12-08 · Actualisé le 2026-12-08 · branche `change/021-correctifs-outil-de-livraison` · HEAD `1b376b2`

## Objectif
Rendre l'outil de livraison utilisable tel que `docs/livraison.md` l'écrit.

## Contexte à charger
à situer    `openspec/changes/021-correctifs-outil-de-livraison/` — proposal, deux deltas, design, revue de sécurité, huit tickets ; `run` les lit lui-même
à situer    `docs/livraison.md` — chaque ticket nomme le passage qu'il corrige
à situer    PR #390 — son corps liste les huit défauts d'origine et ce qui n'a pas été fait
à situer    `~/projets/colibri-temoin/` — instance.json, inventaire, captures ; hors du dépôt
à situer    https://claude.ai/artifact/S2u6HBMfUWoawrQbKa47PJ — le cahier de l'épreuve, 44 cas datés

## Acquis
- Je n'ai plus aucun accès aux comptes témoins : tout constat y passe par l'humain, avec l'adresse du client.
- Le poste a été déconnecté de `wrangler` pendant l'épreuve ; l'humain doit rejouer `wrangler login`.
- J'ai nommé les versions avec un « v » (`v0.1`, `v0.1.1`) sans que l'humain le demande ; il ne s'y est pas opposé.
- J'ai commité les documents du change 021 et ses tickets en local, sans demande préalable ; l'humain ne s'y est pas opposé.
- J'ai confirmé le 2026-12-08, dans la référence de l'API de Cloudflare, la lecture des déclencheurs que le design (D5) dit encore « à confirmer » ; je n'ai pas corrigé le design, le découpage en tickets ne touche pas au change.
- J'ai porté `package.json` à `0.1.1`, numéro déjà étiqueté sur un commit plus ancien : j'allais rappeler qu'il faut le monter avant d'étiqueter la prochaine version.
- J'ai laissé sur la forge les deux branches fusionnées (#391, #392) ; l'humain n'a pas dit s'il voulait que je les supprime.

## Prochaine étape
J'allais demander à l'humain s'il voulait une PR qui porte le change 021 et ses tickets vers `main` avant le premier run, puis lancer `/scd-spec-dev:run 021-correctifs-outil-de-livraison 01`.

## Écarté
- Lancer le workflow `run` pour le ticket 12 — ses agents n'avaient que la connexion du compte de recette, avec un risque d'écriture sur la recette.
- Resserrer la liste à proscrire pour faire passer `controler` — le défaut était réel, il a été corrigé dans le produit.
- Passer à `inventaire` le jeton de la connexion `wrangler` — l'épreuve n'aurait rien dit de la clé qu'un intégrateur doit créer.
- Attendre le passage réel du dimanche pour l'appel hebdomadaire — cinq jours, et aucun moyen de relire les journaux d'ici.
- Corriger les défauts du produit dans la PR du ticket 12 — le ticket l'interdit.
- Déplacer l'étiquette `v0.1` — elle était déjà publiée.
- Changer l'horaire du déclencheur en `17 4 * * 2` pour qu'il passe le lundi — j'ai corrigé le seul commentaire ; changer l'horaire est un changement de comportement, que l'humain n'a pas demandé.
- Écrire `ux.md` et `test-plan.md` pour le change 021 — l'éditrice ne voit rien de ce change ; le plan de test n'est pas requis et n'a pas été demandé.
- Jouer le ticket 08 sur les comptes témoins — je n'y ai plus d'accès ; l'humain a retenu le compte de recette.
