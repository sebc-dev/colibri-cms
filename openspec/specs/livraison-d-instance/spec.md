# Livraison d'instance — Spécification

## Purpose

Mettre en service une instance entièrement dans les comptes du client, par des gestes écrits et
outillés, de sorte qu'elle ne coûte rien, ne dépende d'aucun identifiant ni d'aucun traitement de
l'intégrateur, et continue de servir, d'ouvrir l'administration et de publier après le retrait de
tous ses accès (FR-098 à FR-104, SC-001, SC-012, SC-013).

## Requirements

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

### Requirement: La mise en ligne met la base à niveau, puis déploie

La mise en ligne d'une instance SHALL être une commande unique, identique d'un client à l'autre, qui
s'exécute dans le compte du client à chaque changement de la branche principale de son dépôt. Elle
met d'abord la base au niveau de la version, puis déploie cette version. Si la mise à niveau de la
base échoue, rien n'est déployé et le site en ligne reste celui d'avant (FR-102, FR-104).

#### Scenario: Une base neuve est mise à niveau avant le premier déploiement
- **WHEN** la mise en ligne s'exécute pour la première fois, sur une base vide
- **THEN** toutes les mises à niveau de la base sont appliquées, dans l'ordre
- **AND** la version est déployée ensuite

#### Scenario: Une base déjà à niveau n'est pas touchée
- **WHEN** la mise en ligne s'exécute sur une base déjà au niveau de la version
- **THEN** aucune mise à niveau n'est appliquée
- **AND** les brouillons, le contenu publié, les demandes et l'adresse autorisée sont inchangés

#### Scenario: Une mise à niveau qui échoue ne déploie rien
- **WHEN** une mise à niveau de la base échoue pendant la mise en ligne
- **THEN** la version n'est pas déployée
- **AND** le site en ligne reste celui d'avant
- **AND** les mises à niveau déjà appliquées restent appliquées

#### Scenario: Une publication de l'éditrice déclenche la même commande
- **WHEN** l'éditrice publie et que le dépôt du client reçoit le contenu publié
- **THEN** la même commande de mise en ligne s'exécute, sans geste de personne

#### Scenario: Les images ne déclenchent rien seules
- **WHEN** seule la branche des images change
- **THEN** aucune mise en ligne ne s'exécute

### Requirement: La base de l'instance est créée une seule fois, dans le compte du fichier d'instance

L'outil de livraison SHALL créer la base de l'instance dans le compte de la plateforme que désigne
le fichier d'instance du dépôt du client, quand ce compte n'en porte pas. Il NE DOIT jamais en créer
une seconde. Chaque geste de l'outil qui agit sur la plateforme vise ce compte et aucun autre : quand
la connexion de la personne qui livre n'y donne pas accès, ou que le fichier d'instance ne désigne
aucun compte, le geste échoue sans rien écrire.

#### Scenario: Un compte sans base reçoit la sienne
- **WHEN** la création de la base est lancée sur un compte qui n'en porte pas
- **THEN** la base existe dans ce compte, sous le nom commun à toutes les instances

#### Scenario: Un compte qui a déjà sa base n'en reçoit pas une seconde
- **WHEN** la création de la base est relancée sur un compte qui porte déjà la base de l'instance
- **THEN** aucune base n'est créée
- **AND** l'outil dit que la base existe déjà

#### Scenario: Les gestes visent le compte du fichier d'instance
- **WHEN** un geste de l'outil qui agit sur la plateforme est lancé
- **THEN** il s'adresse au compte que désigne le fichier d'instance, quel que soit le compte par défaut de la connexion

#### Scenario: Une connexion sans accès à ce compte n'écrit rien
- **WHEN** un geste est lancé alors que la connexion de la personne qui livre ne donne pas accès au compte du fichier d'instance
- **THEN** le geste échoue en le disant
- **AND** rien n'est écrit, dans aucun compte

#### Scenario: Sans compte désigné, aucun geste ne part
- **WHEN** un geste qui agit sur la plateforme est lancé alors que le fichier d'instance ne porte pas l'identifiant du compte
- **THEN** le geste échoue en nommant le champ manquant
- **AND** aucune commande ne part vers la plateforme

### Requirement: La première adresse autorisée est semée une seule fois

L'outil de livraison SHALL inscrire la première adresse autorisée d'une instance qui n'en a aucune.
Il NE DOIT jamais remplacer ni ajouter une adresse sur une instance qui en a déjà une : la remplacer
est un geste de l'éditrice dans l'administration (capacité `remplacement-adresse-autorisee`).

#### Scenario: Une instance sans adresse reçoit la sienne
- **WHEN** le semis est lancé avec une adresse bien formée sur une instance qui n'a aucune adresse autorisée
- **THEN** cette adresse devient l'adresse autorisée
- **AND** l'écran de connexion lui envoie un code quand elle le demande

#### Scenario: Une instance déjà semée est refusée
- **WHEN** le semis est lancé avec une autre adresse sur une instance qui a déjà une adresse autorisée
- **THEN** le semis est refusé en le disant
- **AND** l'adresse autorisée est inchangée

#### Scenario: Semer la même adresse deux fois ne change rien
- **WHEN** le semis est relancé avec l'adresse déjà autorisée
- **THEN** l'instance garde une seule adresse autorisée, la même

#### Scenario: Une adresse mal formée est refusée
- **WHEN** le semis est lancé avec une adresse vide ou mal formée
- **THEN** le semis est refusé en le disant
- **AND** rien n'est écrit dans la base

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

### Requirement: Tout objet attaché à une identité existe au nom du client

À la livraison, chaque clé et chaque raccordement dont le fonctionnement dépend de la personne qui
l'a créé SHALL avoir été créé dans une session du client : la clé du dépôt, la clé des adresses
e-mail, la clé de construction, et le raccordement du dépôt à la construction. Aucun traitement
nécessaire au fonctionnement de l'instance ne s'exécute hors des comptes du client (FR-098, FR-102).
La preuve en est l'effet : l'exigence « L'instance survit au retrait des accès de l'intégrateur ».

#### Scenario: La procédure attribue chaque objet d'identité à une session du client
- **WHEN** la procédure de livraison est lue
- **THEN** la création de la clé du dépôt, de la clé des adresses e-mail, de la clé de construction et du raccordement du dépôt y est placée dans une session du client

#### Scenario: La mise en ligne s'exécute dans le compte du client
- **WHEN** le dépôt du client change et qu'une mise en ligne s'exécute
- **THEN** elle s'exécute dans le compte du client, sans poste ni service de l'intégrateur

### Requirement: L'instance survit au retrait des accès de l'intégrateur

Après le retrait de tous les accès de l'intégrateur aux comptes du client, l'instance SHALL continuer
de servir le site public, d'ouvrir une session d'administration et de mener une publication jusqu'en
ligne (FR-099, FR-100, FR-101, SC-012).

#### Scenario: Le site reste servi
- **WHEN** tous les accès de l'intégrateur ont été retirés
- **THEN** les pages du site public répondent comme avant

#### Scenario: L'administration s'ouvre
- **WHEN** tous les accès de l'intégrateur ont été retirés, et que l'éditrice demande un code à l'écran de connexion
- **THEN** le code arrive à l'adresse autorisée
- **AND** il ouvre une session

#### Scenario: Une publication aboutit jusqu'en ligne
- **WHEN** tous les accès de l'intégrateur ont été retirés, et que l'éditrice publie une correction
- **THEN** la publication aboutit
- **AND** la correction est visible sur le site public

#### Scenario: Une demande est toujours acheminée
- **WHEN** tous les accès de l'intégrateur ont été retirés, et qu'un visiteur envoie une demande
- **THEN** la demande arrive à l'adresse autorisée et figure dans la liste des demandes

#### Scenario: La clé d'écriture est toujours acceptée à l'échéance hebdomadaire
- **WHEN** tous les accès de l'intégrateur ont été retirés, et que l'échéance hebdomadaire survient
- **THEN** la trace du passage dit que la clé a été acceptée

### Requirement: L'instance ne coûte rien et n'enregistre aucun moyen de paiement

Une instance livrée SHALL fonctionner sans service payant ni abonnement, et sans moyen de paiement
enregistré sur le compte de la plateforme ni sur le compte du dépôt (FR-103, SC-001). Le nom de
domaine du client est un prérequis de la livraison, acheté par le client hors de ces deux comptes.

#### Scenario: Aucun moyen de paiement à la livraison
- **WHEN** le compte de la plateforme et le compte du dépôt sont consultés à la livraison
- **THEN** aucun moyen de paiement n'y est enregistré

#### Scenario: Le nom de domaine n'est pas acheté dans le compte de la plateforme
- **WHEN** le compte de la plateforme est consulté à la livraison
- **THEN** le nom de domaine y est géré, sans y avoir été acheté ni y être renouvelé

#### Scenario: Aucun service payant n'est employé
- **WHEN** l'inventaire d'une instance livrée est lu
- **THEN** aucune de ses liaisons ne relève d'un service payant ou d'un abonnement

### Requirement: Le moyen de reprise est en place à la livraison, créé par l'éditrice

La livraison SHALL se terminer avec un code de secours en place, créé par l'éditrice depuis sa propre
session, ouverte par l'adresse autorisée. Ni l'intégrateur ni l'outil de livraison ne créent, ne
voient, ne transmettent ce code (FR-009, FR-011, ADR-0032).

#### Scenario: Un code de secours est en place à la fin de la livraison
- **WHEN** la livraison est terminée
- **THEN** l'écran « Code de secours » dit qu'un code est en place

#### Scenario: L'outil de livraison n'offre aucun geste sur le code de secours
- **WHEN** les gestes de l'outil de livraison sont énumérés
- **THEN** aucun ne crée, ne lit ni ne remplace le code de secours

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

### Requirement: La clé d'accès de la personne qui livre n'est confiée à aucune commande

L'outil de livraison SHALL ne confier la clé d'accès de la personne qui livre à aucune commande qu'il
lance, quel que soit le geste : ni à la commande de la plateforme, ni à celle de la forge, ni à
celles qui lisent ou écrivent un dépôt versionné. La clé SHALL n'être employée que par les lectures
de la plateforme qui en ont l'usage, faites par l'outil lui-même. Une automatisation locale du dépôt
du client, déclenchée par un geste de l'outil, NE DOIT PAS pouvoir la lire. La présence de la clé sur
le poste NE DOIT PAS changer ce que font les gestes qui ne l'emploient pas (FR-098, SC-013).

#### Scenario: La préparation du dépôt ne confie pas la clé aux commandes du dépôt du client
- **WHEN** la préparation du dépôt du client est jouée sur un poste où la clé d'accès de la personne qui livre est fournie, et que le dépôt du client porte une automatisation locale déclenchée à chaque enregistrement
- **THEN** la préparation aboutit
- **AND** cette automatisation n'a pas reçu la clé

#### Scenario: Le contrôle d'instance ne confie pas la clé aux commandes qui lisent le dépôt
- **WHEN** le contrôle d'instance est joué sur un poste où la clé d'accès de la personne qui livre est fournie
- **THEN** aucune commande lancée pour lire le dépôt, son historique ou ses anciennes versions ne reçoit la clé

#### Scenario: L'inventaire ne confie la clé à aucune commande
- **WHEN** l'inventaire est lancé alors que la personne qui livre a fourni sa clé d'accès
- **THEN** aucune commande lancée par l'inventaire ne reçoit la clé, celle qui juge l'emplacement désigné comprise
- **AND** les membres du compte et l'horaire du déclencheur figurent à l'inventaire

#### Scenario: La création de la base et le semis de la première adresse partent sans la clé
- **WHEN** la base est créée, ou la première adresse autorisée semée, sur un poste où la clé d'accès de la personne qui livre est fournie
- **THEN** la commande de la plateforme part sans cette clé et agit par la connexion

#### Scenario: Les autres réglages du poste sont transmis
- **WHEN** l'outil lance une commande sur un poste où la clé d'accès de la personne qui livre est fournie
- **THEN** la commande reçoit les autres réglages du poste, sans la clé

### Requirement: Un dépôt préparé par l'outil passe le contrôle d'instance

Un dépôt que l'outil de livraison a préparé à partir d'un fichier d'instance prêt SHALL passer le
contrôle d'instance en entier : la préparation ne pose dans le dépôt, ni dans ses fichiers ni dans
son historique, rien que le contrôle refuse. La préparation SHALL aboutir pour chaque fichier
d'instance bien formé, et pas seulement pour l'un d'eux (FR-098, SC-013).

#### Scenario: Un dépôt préparé avec un fichier d'instance prêt passe le contrôle
- **WHEN** la préparation est jouée sur un dépôt vide avec un fichier d'instance prêt, puis le contrôle d'instance lancé sur ce dépôt en désignant des identifiants qui n'y figurent pas
- **THEN** le contrôle rend « prêt »

#### Scenario: La préparation aboutit pour chaque fichier d'instance
- **WHEN** deux dépôts sont préparés de la même version du produit avec deux fichiers d'instance
- **THEN** la préparation aboutit pour chacun des deux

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

### Requirement: L'inventaire ne remplace jamais un inventaire existant

Le geste d'inventaire SHALL refuser d'écrire quand l'emplacement désigné porte déjà une entrée au nom
du fichier daté qu'il s'apprête à écrire. Le refus SHALL nommer l'emplacement et le fichier, dire
qu'il n'est pas remplacé, et dire de le renommer ou de le retirer avant de relancer. Quand l'entrée
est déjà là au lancement, le refus SHALL être dit avant toute lecture de la plateforme. Le geste NE
DOIT PAS remplacer un fichier apparu entre ce contrôle et l'écriture (SC-013).

#### Scenario: Un inventaire du jour déjà présent n'est pas remplacé
- **WHEN** l'inventaire est lancé vers un emplacement qui porte déjà le fichier daté du jour
- **THEN** le geste est refusé en nommant l'emplacement et le fichier
- **AND** le message dit de renommer ou de retirer ce fichier, puis de relancer
- **AND** le fichier présent est inchangé et aucune lecture ne part vers la plateforme

#### Scenario: Un nom déjà pris par autre chose qu'un fichier est refusé de même
- **WHEN** l'inventaire est lancé vers un emplacement où le nom du fichier daté du jour est pris par un dossier ou par un lien
- **THEN** le geste est refusé en nommant l'emplacement et le fichier
- **AND** rien n'est écrit, ni à cet emplacement ni là où le lien mène

#### Scenario: Un fichier apparu pendant le geste n'est pas remplacé
- **WHEN** l'emplacement est libre au lancement, et que le fichier daté du jour y apparaît avant que le geste n'écrive
- **THEN** le geste est refusé en nommant l'emplacement et le fichier
- **AND** le fichier apparu est inchangé et aucun fichier provisoire ne reste

#### Scenario: Un emplacement libre reçoit l'inventaire comme avant
- **WHEN** l'inventaire est lancé vers un emplacement qui ne porte pas le fichier daté du jour
- **THEN** le fichier daté de l'inventaire y est écrit, lisible de son seul propriétaire

#### Scenario: Un inventaire d'un autre jour n'empêche pas l'écriture
- **WHEN** l'inventaire est lancé vers un emplacement qui porte un inventaire daté d'un autre jour
- **THEN** le fichier daté du jour est écrit
- **AND** l'inventaire de l'autre jour est inchangé
