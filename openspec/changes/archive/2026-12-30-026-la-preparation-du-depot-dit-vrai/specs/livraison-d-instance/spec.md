## ADDED Requirements

### Requirement: Un arrêt de la préparation dit l'état où il laisse le dépôt

Quand la préparation du dépôt du client s'arrête sans aboutir, son message SHALL dire l'état où
elle laisse le dépôt : non modifié, remis dans son état d'avant, resté modifié, ou enregistrement
principal posé sans la branche des images. Elle NE DOIT jamais dire qu'un dépôt n'a pas été modifié
quand il l'a été. Un arrêt survenu après le début de l'écriture dans le dépôt SHALL remettre le
dépôt dans l'état où il était avant cette écriture : mêmes fichiers suivis, même dernier
enregistrement, aucune modification en attente. Si cette remise en état échoue, le message SHALL
dire que le dépôt est resté modifié et donner la commande qui le remet (FR-098, FR-106).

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

#### Scenario: Un arrêt sur la branche des images dit que l'enregistrement principal est fait
- **WHEN** l'enregistrement principal est posé, puis l'amorce de la branche des images échoue, à sa création, à la copie des images, à leur ajout ou à son enregistrement
- **THEN** le message dit que l'enregistrement principal est fait
- **AND** il dit que rejouer la même commande amorcera la branche des images
- **AND** rejouer la même commande amorce la branche des images sans toucher à l'enregistrement principal

#### Scenario: Un refus d'avant l'écriture dit toujours que le dépôt n'est pas modifié
- **WHEN** la préparation refuse avant d'avoir écrit dans le dépôt
- **THEN** le message dit que le dépôt n'a pas été modifié
- **AND** le dépôt est identique à ce qu'il était

### Requirement: Une lecture échouée pendant la préparation est rapportée sous sa cause

Quand la préparation ne peut pas lire l'état du dépôt du client ou la liste des images de la source,
elle SHALL s'arrêter en nommant la lecture qui a échoué, sans modifier le dépôt. Elle NE DOIT PAS
rapporter une lecture échouée comme un constat fait sur ce qu'elle n'a pas pu lire : ni des
modifications non enregistrées quand l'état n'a pas été lu, ni des images introuvables quand leur
liste n'a pas été lue. Quand une commande qu'elle lance est introuvable sur le poste, elle SHALL
nommer cette commande, et NE DOIT PAS présenter son absence comme celle d'une version, d'un dépôt
ou d'une image (FR-098).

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

## MODIFIED Requirements

### Requirement: Les gestes de l'outil trouvent leurs commandes sans réglage du poste

L'outil de livraison SHALL lancer la commande de la plateforme installée avec le produit, depuis un
clone du produit dont les dépendances sont installées, sans que la personne qui livre ait à régler
le chemin de recherche des commandes de son poste. Quand une commande dont un geste a besoin est
introuvable, le geste SHALL échouer en nommant cette commande : le message NE DOIT PAS attribuer
l'échec à la connexion ni à un accès manquant. Rien n'est alors écrit sur la plateforme. Rien n'est
écrit non plus dans le dépôt du client ni sur le poste, sauf si la commande vient à manquer alors
que la préparation du dépôt y écrivait déjà : le dépôt est alors remis dans son état d'avant, ou le
message dit qu'il est resté modifié.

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

#### Scenario: Une commande qui vient à manquer pendant l'écriture du dépôt ne le laisse pas sans explication
- **WHEN** la préparation du dépôt a commencé à écrire dans le dépôt du client, puis une commande dont elle a besoin est introuvable
- **THEN** la préparation s'arrête en nommant la commande introuvable
- **AND** le dépôt est remis dans son état d'avant, ou le message dit qu'il est resté modifié et donne la commande qui le remet
