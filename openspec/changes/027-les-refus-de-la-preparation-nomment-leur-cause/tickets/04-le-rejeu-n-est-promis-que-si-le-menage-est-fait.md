# 04 — Le rejeu n'est promis que si le ménage de la branche des images est fait

**Bloqué par :** 02
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/preparation-du-depot.test.ts`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot` : un enregistrement principal,
puis l'amorce de la branche des images (`media`), dans un arbre de travail temporaire. Quand cette
amorce échoue, l'outil retire ce qu'elle a commencé et dit que rejouer la même commande amorcera la
branche. Après ce ticket, il ne le dit qu'après avoir constaté que rien n'en reste. S'il reste la
branche ou son arbre de travail, ou s'il n'a pas pu s'en assurer, il le dit, avec la raison, et donne
la commande qui finit le ménage, à lancer avant de rejouer (issue #469, FR-098, FR-106).

**État du code.** Constaté sur `main` le 2026-12-30 : le ménage lance `git worktree remove --force`
puis `git branch -D media` sans lire aucun des deux codes. Rejoué sur un vrai dépôt : quand la branche
reste avec son enregistrement, l'arrêt promet le rejeu ; le rejeu aboutit, dit « rien à enregistrer »
et ne demande d'envoyer que la branche principale, la branche des images étant tenue pour posée.
`git branch -D media` rend un code non nul chaque fois que la branche n'a pas encore d'enregistrement :
c'est sa réponse habituelle, pas un échec. Un code non nul du retrait de l'arbre ne prouve pas non
plus qu'il en reste. Le ticket 02 a posé la lecture de la raison d'une commande.

**Décision arbitrée par l'humain (2026-12-30).** Un arbre de travail resté seul suspend lui aussi la
promesse du rejeu, bien qu'il ne l'empêche pas : une seule règle, et pas d'entrée oubliée dans le
dépôt du client.

**Ce que ce ticket livre :**

- Le ménage se juge sur ce qui reste. Un code nul vaut preuve. Un code non nul fait lire l'état :
  `git worktree list --porcelain` pour l'arbre (resté si un chemin de la liste finit par le dossier
  temporaire suivi de `branche-media`), `git rev-parse --verify --quiet refs/heads/media` pour la
  branche (absente au seul code 1). Une lecture qui échoue compte comme un reste.
- La lecture n'a lieu qu'après un code non nul : quand les deux commandes de ménage rendent 0, elles
  restent les dernières commandes lancées.
- Rien ne reste : le message d'aujourd'hui, au caractère près.
- Quelque chose reste : un cinquième état du dépôt, « enregistrement principal posé, ménage à finir ».
  Sa fin de message, rendue par une fonction pure, dit que l'enregistrement principal est fait, ce qui
  est resté et pourquoi, puis la commande qui le retire, et que rejouer ensuite la même commande
  amorcera la branche.
- La commande donnée ne porte que ce qui reste : `git -C <dépôt> worktree remove --force <arbre>` pour
  l'arbre, `git -C <dépôt> branch -D media` pour la branche, dans cet ordre, séparées par « ; ». Les
  chemins y sont écrits pour être collés tels quels dans un terminal.
- Le banc des vrais dépôts gagne un essai : un faux `git` qui enregistre pour de vrai sur la branche
  des images, rend un échec, puis refuse son retrait ; la commande du message est ensuite lancée, et
  la préparation rejouée.
- `docs/livraison.md`, au point qui dit que faire d'un refus, décrit ce cas.

**Hors périmètre.** Le retrait de l'arbre de travail quand l'amorce réussit. Faire aboutir le ménage
à tout prix. Faire reconnaître au rejeu une branche restée. Le clone en avance sur le dépôt du client
(issue #470).

## Critères

- [x] Quand l'enregistrement principal est posé, puis que l'amorce de la branche des images échoue, à sa création, à la copie des images, à leur ajout ou à son enregistrement, et que rien n'en reste après le ménage, le message dit que l'enregistrement principal est fait et que rejouer la même commande amorcera la branche des images ; rejouer la même commande amorce la branche sans toucher à l'enregistrement principal   (SC-04a)
- [x] Quand l'amorce échoue avant que la branche des images ne porte un enregistrement, et que la commande qui retire cette branche répond qu'elle n'existe pas, le message dit que rejouer la même commande amorcera la branche des images et n'annonce aucun ménage à finir   (SC-04b)
- [x] Quand l'amorce échoue alors que la branche des images porte déjà un enregistrement, et que son retrait échoue, le message dit que l'enregistrement principal est fait et que la branche des images est restée, avec la raison de l'échec du retrait ; il donne la commande qui finit le ménage, à lancer avant de rejouer ; il ne dit pas que rejouer la même commande suffit   (SC-04c)
- [x] Quand l'amorce échoue, et que le retrait de son arbre de travail temporaire échoue en le laissant connu du dépôt, le message dit que cet arbre de travail est resté et donne la commande qui le retire   (SC-04d)
- [x] Quand l'amorce échoue, que son ménage échoue, et que la préparation ne peut pas lire ce qui en reste, le message ne dit pas que rejouer la même commande suffit, et il donne la commande qui finit le ménage   (SC-04e)
- [x] Quand un arrêt sur la branche des images a laissé cette branche ou son arbre de travail, que la commande donnée par le message est lancée, puis la même préparation rejouée, la branche des images est amorcée et porte chaque image que le contenu de départ désigne ; l'enregistrement principal est inchangé ; la préparation dit d'envoyer la branche des images   (SC-04f)
