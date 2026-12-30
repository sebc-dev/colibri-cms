## Why

Le change `026-la-preparation-du-depot-dit-vrai` a fait dire à la préparation du dépôt du client
(geste `depot` de l'outil de livraison) l'état où chaque arrêt laisse le dépôt. Les relectures de ses
tickets ont laissé quatre écarts, consignés dans les issues #463, #464, #468 et #469 : un refus qui dit
deux fois la même chose, une commande absente du poste (`tar`) qui n'est pas nommée, une remise en
état qui échoue sans dire pourquoi, et un ménage raté après lequel l'outil promet un rejeu qui ne
fera pas ce qu'il annonce. Les quatre ont été reproduits le 2026-12-30 sur de vrais dépôts jetables.
Le dernier est le plus coûteux : la personne qui livre rejoue, l'outil aboutit, et ne lui dit pas
d'envoyer la branche des images.

Ce change sert l'Epic D, stories « 020 — Déployer une instance au nom du client » et « 023 — Déployer
une nouvelle version sur une instance existante » (toutes deux livrées, corrigées ici), et les
exigences FR-098, FR-105 et FR-106 : la préparation est le geste qui écrit dans le dépôt du client, à
la livraison comme à chaque nouvelle version.

## What Changes

- **Une commande introuvable est dite une fois, et ce qui n'a pas été écrit aussi (#463).**
  Aujourd'hui, la préparation dit « Rien n'a été écrit. Le dépôt n'a pas été modifié. » ; l'inventaire
  a le même doublon (« Rien n'a été écrit. L'inventaire n'a pas été écrit. »). Chaque geste ne garde
  que sa propre phrase. Les messages de la création de la base et du semis ne changent pas.
- **`tar` absent du poste est nommé (#464).** Trois étapes de la préparation lancent `tar` à
  l'intérieur d'un script ; son absence est aujourd'hui rapportée comme un échec de l'étape, sans
  autre détail. Elle est désormais dite comme celle de `git` ou de `sh` : la commande est nommée, avec
  l'invitation à l'installer. Quand une de ces trois étapes échoue pour une autre raison, son refus
  porte la raison que la commande a donnée.
- **Une remise en état qui échoue dit pourquoi (#468).** Le message dit déjà que le dépôt est resté
  modifié et donne la commande qui le remet ; il porte en plus la raison de l'échec, pour que la
  personne qui livre la lève avant de lancer cette commande.
- **Le rejeu n'est promis que si le ménage est fait (#469).** Après un arrêt sur la branche des
  images, l'outil retire ce que l'amorce a commencé. Il vérifie désormais que rien n'en reste avant de
  dire que rejouer amorcera la branche. S'il en reste quelque chose, il le dit, avec la raison et la
  commande qui finit le ménage.

Aucun changement cassant : l'appel des gestes, leurs options, leurs codes de sortie et ce que la
préparation produit quand elle aboutit ne changent pas.

Hors périmètre : le clone en avance sur le dépôt du client (#470) ; les arrêts prouvés seulement avec
des réponses fabriquées (#471), sauf ceux que ce change touche ; la suppression de `tar` ou de `sh`
de la préparation ; le ménage de l'arbre de travail temporaire quand l'amorce **réussit**.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `livraison-d-instance` : une commande absente du poste est nommée même quand elle est lancée à
  l'intérieur d'un script, et ce qui n'a pas été écrit est dit une seule fois ; une remise en état qui
  échoue dit sa raison ; un arrêt sur la branche des images ne promet le rejeu que si le ménage est
  fait, et sinon donne la commande qui le finit.

## Impact

- **Code** : `src/platform/instance/preparation-du-depot.ts`,
  `src/platform/instance/depot-du-client.ts`, `src/platform/instance/plateforme-de-livraison.ts`,
  `scripts/livraison.mjs` (message de l'inventaire).
- **Tests** : `tests/unit/preparation-du-depot.test.ts`, `tests/unit/depot-du-client.test.ts`,
  `tests/unit/plateforme-de-livraison.test.ts`, `tests/unit/inventaire-de-livraison.test.ts`,
  `tests/static/depot-du-client-statique.test.ts` et le banc `scripts/batir-site-jetable.mjs`. Aucune
  assertion existante n'est à retirer.
- **Documents** : `docs/livraison.md`, prérequis du poste et point P3 (que faire d'un refus).
- **Ligne de commande de l'intégrateur** : inchangée.
- **Instance en service, éditrice** : aucun effet. Aucun texte vu par l'éditrice n'est touché :
  l'outil est celui de l'intégrateur.
- **Dépendances** : aucune nouvelle.
