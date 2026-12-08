## Surface

Ce change ne touche que l'outil de livraison, joué sur le poste de l'intégrateur. Il n'ajoute aucune
route, aucune liaison, aucun secret au Worker, et rien de ce que voit l'éditrice.

- **Une lecture de plus sur la plateforme** : l'horaire du déclencheur, par la clé d'accès de
  l'intégrateur (design D5).
- **Un changement de porteur pour deux lectures** : les secrets posés et les bases passent de la clé
  à la connexion `wrangler` (D4). La clé perd une permission.
- **Une entrée neuve à l'appel** : l'emplacement de l'inventaire, `--sortie <dossier>` (D3).
- **Une lecture neuve d'un contenu non maîtrisé** : l'historique du dépôt du client, dont les
  auteurs et les messages sont écrits par d'autres que l'outil — le client, la forge, l'éditrice par
  ses publications (D7).
- **Un binaire désigné par chemin** : `wrangler`, pris dans le clone du produit et non plus dans le
  `PATH` (D1).
- **Une identité imposée** aux enregistrements que la préparation pose (D6).

## Menaces

1. **La clé de l'intégrateur fuit sur le poste.** La lecture des membres, livrée par le change 020,
   compose l'en-tête d'autorisation dans la ligne de commande de `curl` : le shell y développe
   `$CLOUDFLARE_API_TOKEN`, et la valeur est lisible dans la liste des processus du poste le temps de
   l'appel. La lecture du déclencheur, écrite sur le même modèle, doublerait cette exposition.
2. **La clé arrive là où elle n'a rien à faire.** L'environnement du poste est transmis entier à
   chaque commande : `wrangler`, mais aussi `gh` et `git`, reçoivent aujourd'hui la clé.
3. **La clé est plus large que son emploi.** Une clé à trois permissions, oubliée sur le poste ou non
   révoquée, ouvre plus que ce que l'inventaire lit.
4. **Un contenu de l'historique trompe le contrôle.** Un fichier `.mailmap`, une référence de
   remplacement ou une greffe du dépôt peut faire afficher à git une autre identité que celle
   réellement enregistrée : un enregistrement au nom de l'intégrateur passerait pour propre.
5. **Un contenu de l'historique atteint le terminal.** Un message ou un nom d'auteur peut porter des
   séquences de contrôle ; recopié dans un message de refus, il réécrirait l'affichage de qui livre.
6. **Un identifiant ou une clé reste dans une ancienne version d'un fichier.** Enregistré puis
   retiré par un enregistrement suivant, il n'est plus dans les fichiers versionnés mais reste
   lisible dans l'historique par quiconque clone le dépôt. Pour une clé, c'est la menace 1 du
   change 020, que son contrôle ne couvrait que dans l'état courant des fichiers.
7. **Le contrôle lit un historique incomplet.** Il lit le clone local : un enregistrement présent sur
   la forge et jamais récupéré lui échappe.
8. **L'inventaire est écrit là où il se propage.** Il porte l'adresse de l'intégrateur et celle du
   client ; écrit dans un dépôt versionné, il peut être enregistré puis envoyé.
9. **L'emplacement désigné détourne une commande.** Une valeur de `--sortie` qui commence par un
   tiret, ou qui porte des caractères du shell, est passée à `git`.
10. **Le mauvais binaire est lancé.** Un `wrangler` d'une autre version, ou posé par un tiers dans
    le `PATH`, agit sur le compte du client avec la connexion de l'intégrateur.
11. **L'identité neutre désigne quelqu'un.** La forge rattache un enregistrement au compte qui
    possède l'adresse de son auteur : une adresse réelle attribuerait les enregistrements de
    livraison à un tiers.

## Mitigations

- **M1** (menace 1) — Aucune valeur de clé ne figure dans les arguments d'une commande lancée par
  l'outil. La lecture du déclencheur et, dans le même ticket, la lecture des membres passent
  l'autorisation sans qu'elle entre dans une ligne de commande : par un accès qui lit la clé dans
  l'environnement et interroge la plateforme depuis le processus de l'outil, ou, à défaut, par un
  moyen de `curl` qui lit la variable lui-même. Un test capture chaque appel d'`executer` et vérifie
  qu'aucun argument ne porte la valeur d'une clé factice posée dans l'environnement. **Point à
  porter par le ticket de D5 ; il corrige aussi l'existant.**
- **M2** (menace 2) — La clé est retirée de l'environnement de toute commande qui n'en a pas l'usage
  : les lectures par `wrangler` (D4), et aussi `gh` et `git`, qui ont leurs propres accès. Un test
  vérifie, appel par appel, quelles commandes reçoivent la clé : seules les deux lectures de la
  plateforme qui l'emploient.
- **M3** (menace 3) — La clé porte deux permissions en lecture, limitées au compte du client, avec
  une fin au lendemain ; la procédure garde son retrait et sa révocation juste après l'inventaire.
  Si la confirmation demandée par D5 montre qu'une permission plus étroite suffit à lire l'horaire,
  elle est retenue.
- **M4** (menace 4) — L'historique est lu sans les mécanismes de réécriture de git : champs bruts de
  l'auteur et de la personne qui a posé l'enregistrement (ceux que `.mailmap` ne touche pas), objets
  de remplacement ignorés. Un test pose un `.mailmap` qui renomme l'auteur proscrit et vérifie que
  le contrôle refuse toujours.
- **M5** (menace 5) — Un refus au titre de l'historique ne recopie aucun contenu de l'enregistrement
  : il nomme l'identifiant abrégé de l'enregistrement, l'endroit (auteur, personne qui l'a posé,
  message) et l'identifiant proscrit tel que reçu de l'appel. Ni le message ni le nom lu dans
  l'historique ne sont écrits sur la sortie. Un test pose un message porteur d'une séquence
  d'échappement et vérifie que la sortie ne la contient pas.
- **M6** (menace 6) — Tranché par l'humain le 2026-12-08 : le contrôle lit le contenu de chaque
  ancienne version de chaque fichier, sur toutes les branches, et lui applique les deux recherches
  des fichiers versionnés, identifiants à proscrire et formes de clé (design D7). La recherche des
  clés s'exerce même sans liste à proscrire. Le refus nomme le fichier et dit « ancienne version » ;
  il ne recopie ni la valeur d'une clé ni aucun contenu lu. Des tests posent un identifiant puis une
  clé factice dans un fichier, les retirent par un enregistrement suivant, et vérifient le refus et
  l'absence de la valeur dans la sortie. **Limite assumée** : dans un dépôt déjà envoyé,
  l'historique ne se réécrit pas ; une clé trouvée là se révoque chez son émetteur, et
  `docs/livraison.md` le dit.
- **M7** (menace 7) — La procédure joue le contrôle sur le clone qui vient d'être préparé, avant le
  premier envoi : le clone local est alors tout l'historique. Pour un dépôt déjà en service, elle
  demande un clone à jour. L'outil ne récupère rien lui-même : le contrôle reste sans écriture.
- **M8** (menace 8) — L'emplacement est jugé avant toute lecture ; un emplacement dans un arbre de
  travail git est refusé, celui du client comme celui du produit (D3). Le fichier est écrit lisible
  de son seul propriétaire. Un test désigne un dossier du clone du client, puis un dossier d'un autre
  dépôt, et vérifie le refus et l'absence d'écriture.
- **M9** (menace 9) — L'emplacement n'est jamais interpolé dans une chaîne de shell : il est passé
  comme un argument distinct, valeur de l'option `-C` de `git`, donc lu comme un chemin même s'il
  commence par un tiret. Un test désigne un emplacement commençant par un tiret et un autre portant
  un point-virgule, et vérifie qu'aucune autre commande ne part.
- **M10** (menace 10) — `wrangler` est lancé par son chemin dans le clone du produit, à la version
  du verrou installée par `npm ci` (D1). Aucun repli sur le `PATH` : un binaire absent est une
  commande introuvable, dite comme telle (D2).
- **M11** (menace 11) — L'identité neutre garde une adresse sous le domaine réservé `.invalid`, qui
  n'appartient à personne et qu'aucun compte de la forge ne peut posséder. Elle est une constante du
  produit ; un test vérifie que son adresse finit par `.invalid`.

## Données

- **L'inventaire** porte l'adresse de l'intégrateur, celle du client et des noms de comptes, aucune
  valeur de clé (inchangé). Il n'est plus écrit dans un dépôt versionné et n'est lisible que de son
  propriétaire. Il se range avec les preuves de la livraison.
- **L'historique du dépôt du client** porte les noms et adresses de ceux qui y ont enregistré : le
  client, et l'éditrice si la clé du dépôt est à son nom. Le contrôle les lit en mémoire pour les
  comparer à la liste à proscrire ; il ne les écrit ni sur la sortie, ni dans un fichier.
- **La liste à proscrire** reste lue du seul appel (change 020, M10) : elle entre dans l'historique
  de commandes du poste de l'intégrateur, dont ce sont les propres identifiants.
- **L'emplacement de l'inventaire et l'adresse du client** entrent dans l'historique de commandes du
  poste ; la procédure demande déjà de le purger.
- **Aucune donnée personnelle nouvelle** n'est stockée par le produit.
