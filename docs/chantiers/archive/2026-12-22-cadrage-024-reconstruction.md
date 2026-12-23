# Cadrage du change 024 — reconstruire le site sans le CMS

Portée : 024-reconstruire-le-site-sans-le-cms
Ouvert le 2026-12-22 · Actualisé le 2026-12-22 · branche `change/024-reconstruire-le-site-sans-le-cms` · HEAD `ff37944`

## Objectif
Amener le cadrage du change 024 jusqu'à ses tickets : le faire relire, le fusionner dans `main`,
puis le découper.

## Contexte à charger
à situer    `openspec/changes/024-reconstruire-le-site-sans-le-cms/` — le cadrage fusionné ; la commande de découpage le relit elle-même
à situer    `docs/livraison.md` › « Passer à une nouvelle version » — le passage que l'instance témoin devra refaire, à relire au ticket de l'épreuve seulement
à situer    `~/projets/colibri-temoin/passage-v0.2.0/` — outils de relevé de l'épreuve précédente, réutilisables

## Acquis
- L'humain a validé le cadrage avant la fusion, avec les noms `RECONSTRUIRE.md` et
  `npm run reconstruire` que j'avais choisis seul.
- J'ai laissé le poste sur la branche du cadrage, déjà fusionnée, sans supprimer sa branche
  distante : le découpage était à lancer depuis `main` à jour.

## Prochaine étape
Lancer `/scd-spec-dev:tickets 024-reconstruire-le-site-sans-le-cms`. J'allais y proposer deux choses :
que le test qui garde la description de l'envoi voyage avec le ticket qui écrit la procédure, et
que l'épreuve sur l'instance témoin soit un ticket joué en session, pas par le workflow.

## Écarté
- Remplacer le formulaire par les coordonnées du site — écarté par l'humain après une première
  rédaction : cela demandait un mode de construction de plus et un ADR.
- Jouer l'épreuve sur le dépôt de recette — preuve trop faible, ce sont les comptes de l'intégrateur.
- Poser la procédure comme un fichier ordinaire du produit — elle aurait figuré à la racine du produit.
- Lancer le workflow du ticket pour une épreuve sur instance réelle — il ne sait pas attendre les
  gestes de l'humain ; l'épreuve du 023 s'était jouée en session, puis review à part.

## Issue
Fermé le 2026-12-23 : l'objectif est atteint. Le cadrage est fusionné dans `main` (PR #425) et
découpé en cinq tickets, après arbitrage de la granularité (PR #427). Le ticket 02 se vérifie en
test d'abord, et l'épreuve sur l'instance témoin est le ticket 05, joué en session. La dernière
actualisation de cette fiche a rejoint `main` par la PR #426.
