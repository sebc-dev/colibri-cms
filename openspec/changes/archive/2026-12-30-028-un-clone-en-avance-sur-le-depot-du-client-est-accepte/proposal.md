## Why

La préparation du dépôt du client (geste `depot` de l'outil de livraison) refuse un clone qui ne porte
pas le même dernier enregistrement que le dépôt du client, en disant « le clone n'est pas à jour ».
Ce refus protège ce que l'éditrice a publié depuis le dernier passage. Il se trompe dans un cas : un
clone **en avance**, qui porte tout ce que le dépôt du client a reçu, plus des enregistrements pas
encore envoyés. Rejoué le 2026-12-30 sur de vrais dépôts (issue #470) : après un arrêt sur la branche
des images, l'outil promet que rejouer la même commande amorcera cette branche ; si le passage arrêté
avait posé un nouvel enregistrement principal et que la branche principale avait été envoyée avant,
le rejeu est refusé comme « pas à jour ». Le même refus se produit hors de toute panne, dès qu'une
nouvelle version est préparée sans être envoyée puis que la commande est rejouée.

Ce change sert l'Epic D, story « 023 — Déployer une nouvelle version sur une instance existante »
(livrée, corrigée ici), et les exigences FR-105 et FR-106.

## What Changes

- **Un clone en avance n'est plus refusé.** Quand le dernier enregistrement du dépôt du client est un
  ancêtre de celui du clone, la préparation se poursuit.
- **Un clone auquel manque un enregistrement reste refusé**, avec le même message. Cela vaut aussi
  pour un clone qui a divergé, et pour un clone qui ne connaît pas l'enregistrement du dépôt du client.
- **La promesse du rejeu après un arrêt sur la branche des images redevient vraie** dans le cas relevé.

Aucun changement cassant : l'appel du geste, ses options et ses codes de sortie ne changent pas.

Hors périmètre : l'outil n'envoie toujours rien lui-même ; le texte du refus ne change pas ; la ligne
« À envoyer » du message final.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `mise-a-jour-d-instance` : la préparation rejouée accepte un clone en avance sur le dépôt du client,
  et ne refuse que celui auquel manque un enregistrement que ce dépôt a reçu.

## Impact

- **Code** : `src/platform/instance/preparation-du-depot.ts` (étape qui vérifie que le clone est à
  jour).
- **Tests** : `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`
  et le banc `scripts/batir-site-jetable.mjs`. Aucune assertion existante n'est à retirer.
- **Documents** : `docs/livraison.md`, point sur le clone en retard.
- **Instance en service, éditrice** : aucun effet. Aucun texte vu par l'éditrice n'est touché : l'outil
  est celui de l'intégrateur.
- **Dépendances** : aucune nouvelle.
