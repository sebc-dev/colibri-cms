# 02 — Une remise en état qui échoue dit pourquoi

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/platform/instance/depot-du-client.ts`, `src/platform/instance/preparation-du-depot.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/depot-du-client.test.ts`, `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Quand l'enregistrement des
fichiers écrits échoue, la préparation remet le dépôt dans son état d'avant ; si cette remise en état
échoue à son tour, le message dit que le dépôt est resté modifié et donne la commande qui le remet.
Après ce ticket, ce message porte en plus la raison de l'échec de la remise en état, pour que la
personne qui livre lève l'obstacle avant de lancer la commande (issue #468, FR-098, FR-106).

**État du code.** Constaté sur `main` le 2026-12-30 : les commandes de la remise en état ne rendent
qu'un vrai ou faux, et une erreur du disque est attrapée sans être lue. L'état « resté modifié » ne
porte donc aucune raison. Les autres refus qui citent une erreur la coupent à 64 caractères : sur un
index verrouillé, git répond `fatal: Unable to create '<dépôt>/.git/index.lock': File exists.`, et la
coupe retire la fin de la ligne, où se trouve la raison, dès que le chemin du dépôt dépasse 8
caractères.

**Ce que ce ticket livre :**

- La raison d'une commande se lit en un seul endroit, par une fonction pure : la première ligne de son
  erreur, sans caractère de contrôle, ou rien si la commande n'a rien dit ; une commande introuvable y
  est dite comme telle.
- La borne de longueur devient réglable : 64 par défaut, donc inchangée pour les refus existants et
  leurs tests ; 300 pour ces raisons, ce qui laisse entière celle de l'index verrouillé jusqu'à un
  chemin de dépôt de 244 caractères.
- Les deux formes de la remise en état (dépôt déjà préparé, dépôt qui était vide) rendent « remis » ou
  « échoué, avec cette raison » ; un refus du disque y devient une raison. La remise en état s'arrête
  toujours à la première commande qui échoue : c'est sa raison qui est dite.
- Le message « resté modifié » écrit cette raison entre l'état et la commande de secours, qui ne change
  pas. Sans raison, il n'ouvre aucune parenthèse vide et garde son texte actuel.
- Le banc des vrais dépôts gagne un essai : un faux `git`, en tête du `PATH`, dont l'enregistrement
  pose un vrai verrou d'index avant d'échouer, sur un dépôt déjà préparé. Le message relevé porte la
  raison entière.

**Hors périmètre.** Les autres refus qui citent une erreur de git : leur texte et leur borne ne
changent pas. La commande de secours. Les arrêts sur la branche des images (ticket 04).

## Critères

- [x] Quand l'enregistrement des fichiers écrits échoue, puis qu'une commande de la remise en état échoue en donnant sa raison, le message porte la raison de l'échec de l'enregistrement et celle de l'échec de la remise en état ; la raison reste lisible en entier quand elle nomme un fichier du dépôt dont le chemin est long   (SC-02a)
- [x] Quand l'enregistrement des fichiers écrits échoue sur un dépôt qui était vide, puis que le retrait d'un fichier écrit est refusé, le message dit que le dépôt est resté modifié, porte la raison du refus, et donne la commande qui remet le dépôt dans son état d'avant   (SC-02b)
- [x] Quand l'enregistrement des fichiers écrits échoue, puis qu'une commande de la remise en état échoue sans rien dire, le message dit que le dépôt est resté modifié et donne la commande qui le remet, sans annoncer de raison vide   (SC-02c)
