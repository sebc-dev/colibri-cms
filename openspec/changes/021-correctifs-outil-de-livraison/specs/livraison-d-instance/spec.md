## ADDED Requirements

### Requirement: Les gestes de l'outil trouvent leurs commandes sans réglage du poste

L'outil de livraison SHALL lancer la commande de la plateforme installée avec le produit, depuis un
clone du produit dont les dépendances sont installées, sans que la personne qui livre ait à régler
le chemin de recherche des commandes de son poste. Quand une commande dont un geste a besoin est
introuvable, le geste SHALL échouer en nommant cette commande : le message NE DOIT PAS attribuer
l'échec à la connexion ni à un accès manquant, et rien n'est écrit.

#### Scenario: Un geste part sans réglage du poste
- **WHEN** un geste qui agit sur la plateforme est lancé depuis un clone du produit dont les dépendances sont installées, sur un poste dont le chemin de recherche ne contient pas le dossier des outils du clone
- **THEN** la commande de la plateforme installée avec le produit est lancée

#### Scenario: Une commande introuvable est nommée
- **WHEN** un geste est lancé alors qu'une commande dont il a besoin est introuvable sur le poste
- **THEN** le geste échoue en nommant la commande introuvable
- **AND** le message ne dit pas que la connexion n'a pas accès au compte

#### Scenario: Une commande introuvable n'écrit rien
- **WHEN** un geste échoue parce qu'une commande est introuvable
- **THEN** rien n'est écrit, ni sur la plateforme, ni dans le dépôt du client, ni sur le poste

## MODIFIED Requirements

### Requirement: Le dépôt du client est préparé depuis une version du produit

L'outil de livraison SHALL préparer le dépôt d'un client à partir d'une version désignée du produit
et d'un fichier d'instance. Le dépôt préparé porte les fichiers de cette version qui servent à
construire le site, le fichier d'instance fourni, un contenu de départ, et la branche des images dans
l'état que ce contenu demande. Il ne porte ni automatisation de la forge, ni l'outillage et la
documentation de travail de l'intégrateur. Rejouée avec la même version sur un dépôt déjà préparé,
la préparation NE DOIT toucher ni au contenu du site, ni à la branche des images. Chaque
enregistrement que la préparation pose dans l'historique du dépôt, sur la branche principale comme
sur la branche des images, SHALL porter l'identité neutre de la livraison comme auteur et comme
personne qui l'a posé, quelle que soit l'identité réglée sur le poste (FR-098, SC-013).

#### Scenario: Un dépôt vide reçoit le produit, l'instance et un contenu de départ
- **WHEN** la préparation est lancée sur un dépôt vide, avec une version du produit et un fichier d'instance
- **THEN** le dépôt porte les fichiers de cette version et le fichier d'instance fourni
- **AND** il porte un contenu de départ

#### Scenario: La branche des images est amorcée
- **WHEN** la préparation est lancée sur un dépôt vide
- **THEN** la branche des images existe et porte chaque image que le contenu de départ désigne
- **AND** une construction du site depuis ce dépôt aboutit

#### Scenario: Aucune automatisation de la forge n'est déposée
- **WHEN** la préparation est terminée
- **THEN** le dépôt ne porte aucun fichier d'automatisation de la forge

#### Scenario: L'outillage de l'intégrateur n'est pas déposé
- **WHEN** la préparation est terminée
- **THEN** le dépôt ne porte ni l'outillage de recette, ni les documents de travail de l'intégrateur

#### Scenario: Rejouer la préparation garde le contenu
- **WHEN** la préparation est rejouée, avec la même version du produit, sur un dépôt dont le contenu a déjà changé
- **THEN** le contenu du site et la branche des images sont inchangés

#### Scenario: Un fichier d'instance refusé arrête la préparation
- **WHEN** la préparation est lancée avec un fichier d'instance que la construction refuserait
- **THEN** la préparation s'arrête en nommant le champ en cause
- **AND** le dépôt n'est pas modifié

#### Scenario: Les enregistrements posés ne portent pas l'identité du poste
- **WHEN** la préparation est lancée sur un poste où une identité est réglée, pour le poste entier ou pour le clone du dépôt du client
- **THEN** chaque enregistrement posé sur la branche principale porte l'identité neutre de la livraison, comme auteur et comme personne qui l'a posé
- **AND** ni le nom ni l'adresse réglés sur le poste n'y figurent

#### Scenario: La branche des images porte la même identité neutre
- **WHEN** la préparation amorce la branche des images sur un poste où une identité est réglée
- **THEN** l'enregistrement posé sur la branche des images porte l'identité neutre de la livraison

### Requirement: L'inventaire de livraison liste chaque liaison et chaque identifiant, sans valeur

L'outil de livraison SHALL produire un inventaire daté de l'instance. Il liste chaque liaison de la
plateforme, chaque clé que l'instance emploie à l'exécution ou à la construction, chaque raccordement
entre deux comptes, chaque compte ouvert pour l'instance, et les personnes qui ont accès à ces
comptes au moment où il est produit. Pour chaque clé et chaque raccordement, il dit son lieu, le nom
au titre duquel il existe et où sa valeur est rangée ; ces deux dernières mentions sont un constat de
la personne qui livre, que seule l'épreuve du retrait des accès prouve. Il est produit avant ce
retrait. Il NE DOIT porter aucune valeur de clé, aucune partie d'une valeur, ni aucune donnée sur le
moyen de reprise (SC-013, FR-011).

L'inventaire porte l'adresse de la personne qui livre. Il SHALL donc être écrit à un emplacement que
cette personne désigne à l'appel, et l'outil SHALL refuser un emplacement situé dans un dépôt
versionné, celui du client compris, avant toute lecture sur la plateforme.

L'inventaire SHALL relever, sur la plateforme et dans le compte du fichier d'instance, l'horaire du
déclencheur hebdomadaire en service.

La clé d'accès que la personne qui livre fournit pour l'inventaire SHALL n'être employée que pour
les lectures que sa connexion ne permet pas : les membres du compte et l'horaire du déclencheur. Les
lectures que la commande de la plateforme fait par la connexion NE DOIVENT PAS recevoir cette clé.

#### Scenario: Chaque clé que le produit sait lire figure à l'inventaire
- **WHEN** l'inventaire est produit
- **THEN** il porte une ligne pour chaque clé que le produit lit à l'exécution ou à la construction
- **AND** une ligne pour chaque liaison de la configuration de déploiement effective

#### Scenario: L'inventaire ne porte aucune valeur
- **WHEN** l'inventaire est produit sur une instance dont les clés sont posées
- **THEN** il ne porte la valeur d'aucune clé, ni aucune partie d'elle

#### Scenario: L'inventaire ne dit rien du moyen de reprise
- **WHEN** l'inventaire est produit sur une instance dont le code de secours est en place
- **THEN** il ne porte ni le code, ni son empreinte, ni aucune donnée qui aide à le reconstituer

#### Scenario: Une clé posée que le produit ne connaît pas est signalée
- **WHEN** une clé que le produit ne lit pas est posée sur l'instance
- **THEN** l'inventaire la signale comme inconnue du produit

#### Scenario: Une clé attendue mais absente est signalée
- **WHEN** une clé que le produit sait lire n'est pas posée sur l'instance
- **THEN** l'inventaire la signale comme absente, avec le geste que son absence refuse

#### Scenario: L'inventaire nomme chaque personne qui a accès aux comptes
- **WHEN** l'inventaire est produit, avant le retrait des accès
- **THEN** il porte les membres du compte de la plateforme et les collaborateurs du dépôt, tels que relevés dans ces comptes
- **AND** il désigne chacun de ceux qui ne sont pas le client comme à retirer

#### Scenario: Après le retrait, il ne reste que le client
- **WHEN** les accès de l'intégrateur ont été retirés, et que les membres du compte de la plateforme et les collaborateurs du dépôt sont consultés depuis une session du client
- **THEN** aucun de ceux que l'inventaire désignait comme à retirer n'y figure

#### Scenario: L'inventaire est écrit à l'emplacement désigné
- **WHEN** l'inventaire est lancé en désignant un emplacement situé hors de tout dépôt versionné
- **THEN** le fichier daté de l'inventaire est écrit à cet emplacement
- **AND** aucun fichier n'est écrit dans le clone du dépôt du client

#### Scenario: Un emplacement dans le dépôt du client est refusé
- **WHEN** l'inventaire est lancé en désignant un emplacement situé dans le clone du dépôt du client
- **THEN** le geste est refusé en le disant
- **AND** aucun inventaire n'est écrit et aucune lecture ne part vers la plateforme

#### Scenario: Un emplacement dans un autre dépôt versionné est refusé
- **WHEN** l'inventaire est lancé en désignant un emplacement situé dans un dépôt versionné autre que celui du client
- **THEN** le geste est refusé en le disant
- **AND** aucun inventaire n'est écrit

#### Scenario: Sans emplacement désigné, l'inventaire n'est pas produit
- **WHEN** l'inventaire est lancé sans désigner d'emplacement
- **THEN** le geste est refusé en rappelant la forme de l'appel
- **AND** aucun inventaire n'est écrit

#### Scenario: L'horaire du déclencheur en service figure à l'inventaire
- **WHEN** l'inventaire est produit sur une instance dont le déclencheur hebdomadaire est en service
- **THEN** il porte l'horaire de ce déclencheur, tel que la plateforme le rend pour le compte du fichier d'instance

#### Scenario: Une instance sans déclencheur le dit
- **WHEN** l'inventaire est produit sur une instance qui n'a aucun déclencheur en service
- **THEN** il dit qu'aucun déclencheur n'est en service

#### Scenario: Un horaire illisible arrête l'inventaire
- **WHEN** la lecture de l'horaire du déclencheur échoue ou rend une réponse illisible
- **THEN** le geste échoue en nommant cette lecture
- **AND** aucun inventaire n'est écrit

#### Scenario: La commande de la plateforme ne reçoit pas la clé de l'intégrateur
- **WHEN** l'inventaire est lancé alors que la personne qui livre a fourni sa clé d'accès
- **THEN** les lectures faites par la commande de la plateforme partent sans cette clé
- **AND** seules la lecture des membres du compte et celle de l'horaire du déclencheur l'emploient

#### Scenario: Une clé limitée à deux lectures suffit
- **WHEN** l'inventaire est lancé avec une connexion qui donne accès au compte du fichier d'instance, et une clé d'accès qui ne porte que la lecture des réglages du compte et la lecture des Workers
- **THEN** l'inventaire est produit, avec les membres du compte et l'horaire du déclencheur
