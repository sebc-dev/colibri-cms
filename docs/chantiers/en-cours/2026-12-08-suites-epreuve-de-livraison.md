# Suites de l'épreuve de livraison : défauts du produit et archivage du change 020

Portée : 020-deploiement-instance-client
Ouvert le 2026-12-08 · Actualisé le 2026-12-08 · branche `main` · HEAD `995e646`

## Objectif
Rendre l'outil de livraison utilisable tel que `docs/livraison.md` l'écrit, puis archiver le change 020.

## Contexte à charger
à lire      `docs/livraison.md` — la procédure éprouvée, avec les contournements à retirer (193 l.)
à extraire  `scripts/livraison.mjs` › `export async function inventaire` — 480 l., quatre des défauts y vivent
à extraire  `scripts/livraison.mjs` › `async function lancerCommande` — l'appel de `wrangler` sans chemin
à extraire  `openspec/changes/020-deploiement-instance-client/design.md` › `workers-builds` — 471 l., l'écart avec le modèle
à situer    PR #390 — son corps liste les huit défauts du produit et ce qui n'a pas été fait
à situer    `~/projets/colibri-temoin/` — instance.json, inventaire, captures ; hors du dépôt
à situer    https://claude.ai/artifact/S2u6HBMfUWoawrQbKa47PJ — le cahier de l'épreuve, 44 cas datés

## Acquis
- Je n'ai plus aucun accès aux comptes témoins : tout constat y passe par l'humain, avec l'adresse du client.
- Le poste a été déconnecté de `wrangler` pendant l'épreuve ; l'humain doit rejouer `wrangler login`.
- J'ai prescrit la clé d'utilisateur du client pour les adresses, seule forme éprouvée ; l'humain n'a pas tranché entre elle et la clé du compte.
- J'ai nommé les versions avec un « v » (`v0.1`, `v0.1.1`) sans que l'humain le demande ; il ne s'y est pas opposé.
- Les défauts sont de tailles inégales : trois gênent une vraie livraison (`wrangler` introuvable, inventaire écrit dans le clone du client, commits au nom de l'intégrateur) ; les autres sont des libellés.

## Prochaine étape
J'allais demander à l'humain s'il préfère un change neuf pour les défauts de l'outil, ou des corrections directes, puis archiver le change 020.

## Écarté
- Lancer le workflow `run` pour le ticket 12 — ses agents n'avaient que la connexion du compte de recette, avec un risque d'écriture sur la recette.
- Resserrer la liste à proscrire pour faire passer `controler` — le défaut était réel, il a été corrigé dans le produit.
- Passer à `inventaire` le jeton de la connexion `wrangler` — l'épreuve n'aurait rien dit de la clé qu'un intégrateur doit créer.
- Attendre le passage réel du dimanche pour l'appel hebdomadaire — cinq jours, et aucun moyen de relire les journaux d'ici.
- Corriger les défauts du produit dans la PR du ticket 12 — le ticket l'interdit.
- Déplacer l'étiquette `v0.1` — elle était déjà publiée.
