# 04 — Un arrêt sur la branche des images dit que l'enregistrement principal est fait

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Au premier remplissage,
une fois l'enregistrement principal posé, il amorce la branche des images : il la crée, y ajoute les
images que le contenu de départ désigne, puis l'enregistre. Après ce ticket, quel que soit le moment
où l'amorce échoue — création, copie des images, ajout, enregistrement —, le message dit que l'enregistrement principal est fait et que
rejouer la même commande amorcera la branche des images. La personne qui livre sait alors que le
dépôt n'est ni intact ni à réparer : il lui suffit de rejouer (FR-098).

**État du code.** Constaté sur `main` le 2026-12-29 : des quatre arrêts possibles, seul l'échec de
l'ajout des images dit « Le commit principal est fait ; rejouer la même commande amorcera la
branche des images ». L'échec de la création de la branche et celui de son enregistrement rendent
la seule cause, sans dire où en est le dépôt. La copie des images vers l'arbre de la branche n'est
entourée d'aucune protection : une erreur y est levée sans message (constat de la relecture du
ticket 01, PR #460). Le ticket 01 (préparation jouée étape par étape) a
fait de l'amorce une étape du code typé, jouable avec des réponses fabriquées.

**Ce que ce ticket livre :**

- Les quatre arrêts de l'amorce composent leur message de la même façon : la cause, puis l'état du
  dépôt « enregistrement principal posé, branche des images à amorcer », dont la fin de message est
  rendue par une fonction pure. L'arrêt qui le disait déjà garde son sens.
- La copie des images est attrapée : son échec devient un arrêt comme les trois autres, avec sa
  cause.
- Après chacun des quatre arrêts, le dépôt est laissé tel qu'un rejeu de la même commande y amorce
  la branche des images : aucune branche des images à moitié créée ne subsiste, et l'arbre de
  travail temporaire de l'amorce est retiré.
- Le banc des vrais dépôts gagne un essai : un faux `git`, placé en tête du `PATH` comme pour les
  relevés de la clé d'accès, fait échouer une commande de l'amorce sur un dépôt vide et passe la
  main au vrai `git` pour tout le reste ; la même commande est ensuite rejouée sans lui. La consigne
  relève le message de l'arrêt, puis l'état de la branche principale et de la branche des images
  après le rejeu. Les réponses fabriquées prouvent le message pour les quatre arrêts ; seul un vrai
  dépôt prouve que le rejeu amorce.

**Hors périmètre.** La remise en état du dépôt après un arrêt pendant l'écriture (ticket 03) :
l'enregistrement principal étant posé, rien n'est défait ici. Les lectures échouées d'avant
l'écriture (ticket 02).

## Critères

- [x] Une fois l'enregistrement principal posé, quand l'amorce de la branche des images échoue — à sa création, à la copie des images, à leur ajout ou à son enregistrement —, le message dit que l'enregistrement principal est fait et que rejouer la même commande amorcera la branche des images ; rejouer la même commande amorce la branche des images sans toucher à l'enregistrement principal   (SC-04a)
