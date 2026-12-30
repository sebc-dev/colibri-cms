## MODIFIED Requirements

### Requirement: Les gestes de l'outil trouvent leurs commandes sans réglage du poste

L'outil de livraison SHALL lancer la commande de la plateforme installée avec le produit, depuis un
clone du produit dont les dépendances sont installées, sans que la personne qui livre ait à régler
le chemin de recherche des commandes de son poste. Quand une commande dont un geste a besoin est
introuvable, le geste SHALL échouer en nommant cette commande : le message NE DOIT PAS attribuer
l'échec à la connexion ni à un accès manquant. Quand rien n'a été écrit, le message SHALL le dire
une seule fois, dans les mots du geste. Rien n'est alors écrit sur la plateforme. Rien n'est écrit
non plus dans le dépôt du client ni sur le poste, sauf si la commande vient à manquer alors que la
préparation du dépôt y écrivait déjà : le dépôt est alors remis dans son état d'avant, ou le message
dit qu'il est resté modifié.

#### Scenario: Un geste part sans réglage du poste
- **WHEN** un geste qui agit sur la plateforme est lancé depuis un clone du produit dont les dépendances sont installées, sur un poste dont le chemin de recherche ne contient pas le dossier des outils du clone
- **THEN** la commande de la plateforme installée avec le produit est lancée

#### Scenario: Une commande introuvable est nommée
- **WHEN** un geste est lancé alors qu'une commande dont il a besoin est introuvable sur le poste
- **THEN** le geste échoue en nommant la commande introuvable
- **AND** le message ne dit pas que la connexion n'a pas accès au compte

#### Scenario: Une commande introuvable n'écrit rien
- **WHEN** un geste échoue parce qu'une commande est introuvable, sans avoir commencé à écrire dans le dépôt du client
- **THEN** rien n'est écrit, ni sur la plateforme, ni dans le dépôt du client, ni sur le poste

#### Scenario: Ce qui n'a pas été écrit est dit une seule fois
- **WHEN** la préparation du dépôt, l'inventaire, la création de la base ou le semis échoue parce qu'une commande est introuvable, sans avoir rien écrit
- **THEN** le message nomme la commande introuvable, puis dit en une seule phrase ce qui n'a pas été écrit
- **AND** la préparation du dépôt le dit du dépôt, et l'inventaire le dit de l'inventaire

#### Scenario: Une commande qui vient à manquer pendant l'écriture du dépôt ne le laisse pas sans explication
- **WHEN** la préparation du dépôt a commencé à écrire dans le dépôt du client, puis une commande dont elle a besoin est introuvable
- **THEN** la préparation s'arrête en nommant la commande introuvable
- **AND** le dépôt est remis dans son état d'avant, ou le message dit qu'il est resté modifié et donne la commande qui le remet

### Requirement: Un arrêt de la préparation dit l'état où il laisse le dépôt

Quand la préparation du dépôt du client s'arrête sans aboutir, son message SHALL dire l'état où elle
laisse le dépôt : non modifié, remis dans son état d'avant, resté modifié, ou enregistrement
principal posé sans la branche des images, le ménage de cette branche fait ou resté à finir. Elle NE
DOIT jamais dire qu'un dépôt n'a pas été modifié quand il l'a été. Un arrêt survenu après le début
de l'écriture dans le dépôt SHALL remettre le dépôt dans l'état où il était avant cette écriture :
mêmes fichiers suivis, même dernier enregistrement, aucune modification en attente. Si cette remise
en état échoue, le message SHALL dire que le dépôt est resté modifié, dire pourquoi la remise en
état a échoué quand la raison en est connue, et donner la commande qui remet le dépôt.

Un arrêt sur la branche des images SHALL retirer ce que l'amorce en a commencé. Si rien n'en reste,
le message SHALL dire que rejouer la même commande amorcera cette branche. S'il en reste quelque
chose, ou si la préparation n'a pas pu s'assurer du contraire, le message SHALL le dire et donner la
commande qui finit ce ménage, à lancer avant de rejouer ; il NE DOIT PAS dire que rejouer suffit. Un
ménage qui n'avait rien à retirer est un ménage fait (FR-098, FR-106).

#### Scenario: Un échec de l'enregistrement remet un dépôt déjà préparé dans son état d'avant
- **WHEN** la préparation est rejouée sur un dépôt déjà préparé, et que l'enregistrement des fichiers écrits échoue
- **THEN** la préparation s'arrête en nommant l'étape qui a échoué
- **AND** le dépôt porte les mêmes fichiers suivis et le même dernier enregistrement qu'avant, sans modification en attente
- **AND** le message dit que le dépôt a été remis dans son état d'avant

#### Scenario: Un échec de l'enregistrement laisse vide un dépôt qui l'était
- **WHEN** la préparation est lancée sur un dépôt vide, et que l'enregistrement des fichiers écrits échoue
- **THEN** le dépôt ne porte aucun fichier ni aucun enregistrement
- **AND** le message dit que le dépôt a été remis dans son état d'avant

#### Scenario: Une écriture de fichier qui échoue en cours de route est remise elle aussi
- **WHEN** la copie des fichiers préparés dans le dépôt échoue après avoir commencé
- **THEN** la préparation s'arrête en le disant, sans laisser d'erreur non expliquée
- **AND** le dépôt est remis dans son état d'avant

#### Scenario: Une remise en état qui échoue est dite, avec la commande qui remet le dépôt
- **WHEN** l'enregistrement des fichiers écrits échoue, puis la remise en état échoue à son tour
- **THEN** le message dit que le dépôt est resté modifié
- **AND** il donne la commande qui remet le dépôt dans son état d'avant
- **AND** il ne dit pas que le dépôt n'a pas été modifié

#### Scenario: Une remise en état qui échoue dit pourquoi
- **WHEN** l'enregistrement des fichiers écrits échoue, puis une commande de la remise en état échoue en donnant sa raison
- **THEN** le message porte la raison de l'échec de l'enregistrement et celle de l'échec de la remise en état
- **AND** la raison reste lisible en entier quand elle nomme un fichier du dépôt dont le chemin est long

#### Scenario: Une remise en état arrêtée par le disque dit pourquoi
- **WHEN** l'enregistrement des fichiers écrits échoue sur un dépôt qui était vide, puis le retrait d'un fichier écrit est refusé
- **THEN** le message dit que le dépôt est resté modifié et porte la raison du refus
- **AND** il donne la commande qui remet le dépôt dans son état d'avant

#### Scenario: Une remise en état qui échoue sans donner de raison
- **WHEN** l'enregistrement des fichiers écrits échoue, puis une commande de la remise en état échoue sans rien dire
- **THEN** le message dit que le dépôt est resté modifié et donne la commande qui le remet
- **AND** il n'annonce pas de raison vide

#### Scenario: Un arrêt sur la branche des images dit que l'enregistrement principal est fait
- **WHEN** l'enregistrement principal est posé, puis l'amorce de la branche des images échoue, à sa création, à la copie des images, à leur ajout ou à son enregistrement, et que rien n'en reste après le ménage
- **THEN** le message dit que l'enregistrement principal est fait
- **AND** il dit que rejouer la même commande amorcera la branche des images
- **AND** rejouer la même commande amorce la branche des images sans toucher à l'enregistrement principal

#### Scenario: Un ménage qui n'avait rien à retirer n'est pas un échec
- **WHEN** l'amorce échoue avant que la branche des images ne porte un enregistrement, et que la commande qui retire cette branche répond qu'elle n'existe pas
- **THEN** le message dit que rejouer la même commande amorcera la branche des images
- **AND** il n'annonce aucun ménage à finir

#### Scenario: Une branche des images restée après l'arrêt est dite, sans promettre le rejeu
- **WHEN** l'amorce échoue alors que la branche des images porte déjà un enregistrement, et que son retrait échoue
- **THEN** le message dit que l'enregistrement principal est fait et que la branche des images est restée, avec la raison de l'échec du retrait
- **AND** il donne la commande qui finit le ménage, à lancer avant de rejouer
- **AND** il ne dit pas que rejouer la même commande suffit

#### Scenario: Un arbre de travail resté après l'arrêt est dit
- **WHEN** l'amorce échoue, et que le retrait de son arbre de travail temporaire échoue en le laissant connu du dépôt
- **THEN** le message dit que cet arbre de travail est resté, et donne la commande qui le retire

#### Scenario: Un ménage qui ne peut pas être vérifié n'est pas tenu pour fait
- **WHEN** l'amorce échoue, que son ménage échoue, et que la préparation ne peut pas lire ce qui en reste
- **THEN** le message ne dit pas que rejouer la même commande suffit
- **AND** il donne la commande qui finit le ménage

#### Scenario: La commande donnée finit le ménage, puis le rejeu amorce la branche
- **WHEN** un arrêt sur la branche des images a laissé cette branche ou son arbre de travail, que la commande donnée par le message est lancée, puis la même préparation rejouée
- **THEN** la branche des images est amorcée et porte chaque image que le contenu de départ désigne
- **AND** l'enregistrement principal est inchangé
- **AND** la préparation dit d'envoyer la branche des images

#### Scenario: Un refus d'avant l'écriture dit toujours que le dépôt n'est pas modifié
- **WHEN** la préparation refuse avant d'avoir écrit dans le dépôt
- **THEN** le message dit que le dépôt n'a pas été modifié
- **AND** le dépôt est identique à ce qu'il était

### Requirement: Une lecture échouée pendant la préparation est rapportée sous sa cause

Quand la préparation ne peut pas lire l'état du dépôt du client ou la liste des images de la source,
elle SHALL s'arrêter en nommant la lecture qui a échoué, sans modifier le dépôt. Elle NE DOIT PAS
rapporter une lecture échouée comme un constat fait sur ce qu'elle n'a pas pu lire : ni des
modifications non enregistrées quand l'état n'a pas été lu, ni des images introuvables quand leur
liste n'a pas été lue. Quand une commande dont elle a besoin est introuvable sur le poste, qu'elle la
lance elle-même ou à l'intérieur d'un script, elle SHALL nommer cette commande, et NE DOIT PAS
présenter son absence comme celle d'une version, d'un dépôt ou d'une image. Quand l'extraction de la
version, la reprise du contenu ou la reprise des images échoue pour une autre raison, le refus SHALL
porter cette raison dès que la commande en cause l'a donnée (FR-098).

#### Scenario: L'état du dépôt ne peut pas être lu
- **WHEN** la lecture de l'état du dépôt du client échoue
- **THEN** la préparation s'arrête en disant que l'état du dépôt n'a pas pu être lu
- **AND** le message n'annonce pas de modifications non enregistrées
- **AND** le dépôt n'est pas modifié

#### Scenario: Un dépôt qui porte des modifications non enregistrées les nomme
- **WHEN** la préparation est lancée sur un dépôt qui porte des modifications non enregistrées
- **THEN** la préparation s'arrête en nommant chaque chemin modifié
- **AND** le dépôt n'est pas modifié

#### Scenario: La liste des images de la source ne peut pas être lue
- **WHEN** le contenu de départ désigne des images, et que la lecture de la liste des images de la source échoue
- **THEN** la préparation s'arrête en disant que la liste des images de la source n'a pas pu être lue
- **AND** le message ne dit pas que des images sont introuvables
- **AND** le dépôt n'est pas modifié

#### Scenario: La liste des images ne peut pas être lue alors qu'aucune image n'est désignée
- **WHEN** le contenu de départ ne désigne aucune image, et que la lecture de la liste des images de la source échoue
- **THEN** la préparation s'arrête en disant que la liste des images de la source n'a pas pu être lue
- **AND** le dépôt n'est pas modifié

#### Scenario: Une image désignée et absente de la source reste dite introuvable
- **WHEN** la liste des images de la source est lue, et qu'une image désignée par le contenu de départ n'y figure pas
- **THEN** la préparation s'arrête en nommant l'image introuvable
- **AND** le dépôt n'est pas modifié

#### Scenario: Une commande absente du poste est dite introuvable
- **WHEN** une commande que la préparation lance avant d'avoir écrit dans le dépôt est introuvable sur le poste
- **THEN** la préparation s'arrête en nommant la commande introuvable
- **AND** le message ne dit pas qu'une version, un dépôt ou une image est introuvable
- **AND** le dépôt n'est pas modifié

#### Scenario: La commande d'extraction absente du poste est dite introuvable
- **WHEN** la commande `tar` est introuvable sur le poste, et que la préparation en a besoin pour extraire la version, reprendre le contenu du dépôt ou reprendre les images
- **THEN** la préparation s'arrête en nommant `tar` et en invitant à l'installer, comme pour toute autre commande introuvable
- **AND** le message ne dit pas que l'étape a échoué sans autre explication
- **AND** le dépôt n'est pas modifié

#### Scenario: Une extraction qui échoue alors que ses commandes sont présentes dit pourquoi
- **WHEN** l'extraction de la version, la reprise du contenu ou la reprise des images échoue, et que la commande en cause a donné sa raison
- **THEN** la préparation s'arrête en nommant l'étape et en portant cette raison
- **AND** le message ne dit pas qu'une commande est introuvable
- **AND** le dépôt n'est pas modifié
