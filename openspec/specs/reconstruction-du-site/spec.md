# reconstruction-du-site Specification

## Purpose

Permettre à un tiers de rebâtir le site public complet d'un client, images comprises, depuis les
seuls fichiers déposés chez ce client, sans l'administration et sans aucun compte, de sorte que le
client puisse partir sans rien perdre (FR-107, FR-108, FR-109, SC-011).

## Requirements

### Requirement: La procédure de reconstruction est déposée avec les fichiers du client

La préparation du dépôt du client SHALL poser, à la racine du dépôt, un fichier qui décrit la
reconstruction du site. Ce fichier MUST être posé sur un dépôt vide comme sur un dépôt déjà
préparé, MUST être le même pour tous les clients d'une même version, et MUST NOT nommer
l'intégrateur ni aucun de ses comptes.

#### Scenario: Un dépôt préparé porte la procédure
- **WHEN** la préparation aboutit sur un dépôt vide
- **THEN** la racine du dépôt porte le fichier de procédure de reconstruction

#### Scenario: Un dépôt porté à une nouvelle version porte la procédure de cette version
- **WHEN** la préparation est rejouée avec une version plus récente sur un dépôt déjà préparé
- **THEN** le fichier de procédure du dépôt est celui de la nouvelle version

#### Scenario: La procédure est la même d'un client à l'autre
- **WHEN** deux dépôts de clients sont préparés depuis la même version avec deux fichiers d'instance
- **THEN** leurs fichiers de procédure sont identiques

#### Scenario: La procédure ne nomme pas l'intégrateur
- **WHEN** le contrôle d'instance est lancé sur un dépôt préparé, en désignant des identifiants qui n'y figurent pas
- **THEN** le contrôle rend « prêt »

### Requirement: La procédure se suit sans compte et sans l'administration

La procédure de reconstruction SHALL donner, dans l'ordre, chaque geste qui mène des fichiers
déposés au site rebâti, avec les outils à installer et leur version. Aucun geste MUST NOT exiger un
compte de plateforme, une clé, une session de l'administration ni l'intervention de l'intégrateur.
Elle MUST dire ce que le site reconstruit ne fait pas. Elle MUST décrire l'envoi d'une demande tel
que la page le fait : l'adresse visée, ce qui est envoyé, et la réponse attendue pour chaque issue
que la page sait montrer au visiteur. Elle MUST NOT fournir de quoi recevoir une demande.

#### Scenario: Chaque geste se joue avec le dépôt et des outils nommés
- **WHEN** on lit la procédure de reconstruction
- **THEN** chaque geste ne demande que le dépôt du client et des outils que la procédure nomme, sans compte, sans clé et sans passage par l'administration

#### Scenario: La procédure dit ce que le site reconstruit ne fait pas
- **WHEN** on lit la procédure de reconstruction
- **THEN** elle dit que le site reconstruit n'offre aucune administration, qu'un formulaire de devis s'y affiche mais n'envoie aucune demande tant qu'aucun serveur ne le reçoit, et que les coordonnées du site restent affichées sur chaque page

#### Scenario: La procédure décrit l'envoi d'une demande
- **WHEN** on lit la procédure de reconstruction
- **THEN** elle donne l'adresse que le formulaire vise, les renseignements qu'il envoie, et la réponse qui fait lire au visiteur que sa demande est envoyée, qu'un champ est refusé, que le formulaire a changé, que la limite d'envois est atteinte ou que l'envoi a échoué

#### Scenario: La description de l'envoi est celle du code
- **WHEN** l'adresse visée, le nom d'un renseignement envoyé ou une réponse reconnue change dans le formulaire du site
- **THEN** un contrôle du produit échoue tant que la procédure ne dit pas la même chose

#### Scenario: La procédure dit ce que recevoir une demande engage
- **WHEN** on lit la procédure de reconstruction
- **THEN** elle dit que recevoir les demandes reste à écrire par le tiers, et que ce qu'il écrit doit vérifier ce qu'il reçoit et limiter les envois répétés

### Requirement: La reconstruction produit le site complet depuis les seuls fichiers déposés

La commande de reconstruction SHALL produire, depuis un clone du dépôt du client et sans aucune
connexion à un compte, un dossier de fichiers qui se servent tels quels : une page par page déclarée,
avec son contenu publié et ses images. Elle MUST prendre les images sur la branche des images du
dépôt. Elle MUST s'arrêter, en nommant ce qui manque, plutôt que de produire un site incomplet.

#### Scenario: La reconstruction aboutit sans aucun compte
- **WHEN** la commande de reconstruction est lancée dans un clone du dépôt du client, sur un poste qui n'est connecté à aucun compte et ne porte aucune clé
- **THEN** elle aboutit et produit un dossier qui porte une page pour chaque page déclarée

#### Scenario: La reconstruction aboutit dans un conteneur lancé sans réglage
- **WHEN** la commande de reconstruction est lancée dans un environnement où `localhost` désigne d'abord l'adresse IPv6 de la machine, comme un conteneur Docker lancé sans réglage
- **THEN** elle aboutit, sans réglage à faire par celui qui la lance

#### Scenario: La construction reçoit la préférence pour l'adresse IPv4
- **WHEN** la commande de reconstruction est lancée, que celui qui la lance ait déjà posé des réglages de Node ou non
- **THEN** la construction qu'elle lance reçoit la préférence pour l'adresse IPv4 de `localhost`, et garde les réglages de Node déjà posés

#### Scenario: Chaque page porte son contenu publié
- **WHEN** le site est reconstruit depuis un dépôt dont l'éditrice a publié
- **THEN** chaque page reconstruite porte les textes publiés de cette page

#### Scenario: Chaque image publiée est à son emplacement
- **WHEN** le site est reconstruit depuis un dépôt dont une page publiée pose des images
- **THEN** chaque page reconstruite porte ces images aux mêmes emplacements, avec leur description

#### Scenario: Une image dont les octets manquent arrête la reconstruction
- **WHEN** une page publiée pose une image dont la branche des images ne porte pas les octets
- **THEN** la reconstruction s'arrête en nommant cette image, et ne produit aucun site

### Requirement: Le site reconstruit est le site publié, formulaires compris

Les pages du site reconstruit SHALL être celles que produit la construction ordinaire, celle de la
mise en ligne : mêmes textes, mêmes images, mêmes formulaires de devis. La reconstruction MUST NOT
retirer ni remplacer un formulaire. Le dossier produit MUST NOT porter de page de l'administration
ni rien de ce qui reçoit une demande. Il peut garder des fichiers de script que la construction
ordinaire publie déjà avec le site en ligne et qu'aucune de ses pages n'appelle.

#### Scenario: Les pages reconstruites sont celles de la construction ordinaire
- **WHEN** le site est reconstruit puis bâti par la construction ordinaire depuis le même dépôt
- **THEN** chaque page publique a le même contenu dans les deux

#### Scenario: Une page qui pose un formulaire le porte dans le site reconstruit
- **WHEN** le site est reconstruit depuis un dépôt dont une page publiée pose un formulaire de devis
- **THEN** cette page reconstruite porte ce formulaire, avec ses choix et ses prix

#### Scenario: Le dossier produit ne porte que le site public
- **WHEN** on examine le dossier que la reconstruction produit
- **THEN** il ne porte aucune page de l'administration ni aucun programme qui reçoit une demande

#### Scenario: Sans serveur, le visiteur lit que sa demande n'est pas partie
- **WHEN** un visiteur envoie le formulaire d'une page du site reconstruit, servi sans rien qui reçoive la demande
- **THEN** la page lui dit que sa demande n'a pas pu être envoyée, et sa saisie est conservée

### Requirement: Les fichiers déposés décrivent chaque image

Pour chaque image publiée, le dépôt du client SHALL porter une fiche qui donne son identité, son nom
d'origine, ses dimensions et sa description, et la branche des images SHALL porter ses octets sous
cette identité.

#### Scenario: Chaque fiche d'image porte ses quatre renseignements
- **WHEN** on lit les fiches d'images du contenu de départ du produit
- **THEN** chacune porte une identité, un nom d'origine, une largeur, une hauteur et une description

#### Scenario: Une image publiée par l'éditrice a sa fiche et ses octets
- **WHEN** l'éditrice publie une page qui pose une image qu'elle a ajoutée
- **THEN** le dépôt porte la fiche de cette image avec ses quatre renseignements, et la branche des images porte ses octets sous la même identité

### Requirement: L'épreuve de réversibilité est jouée sur une instance réelle

La reconstruction SHALL être éprouvée sur une instance réelle, livrée sur des comptes qui ne sont
pas ceux de l'intégrateur : dans un environnement neuf, depuis un clone de son dépôt et en suivant
la seule procédure déposée. Le site reconstruit MUST être équivalent au site en ligne pour un
visiteur ; seul l'envoi d'une demande n'y aboutit pas. La sortie de l'épreuve MUST être conservée, datée, hors du
dépôt du produit et du dépôt du client.

#### Scenario: La procédure déposée suffit, dans un environnement neuf
- **WHEN** la procédure du dépôt de l'instance témoin est suivie à la lettre dans un environnement neuf, sans compte, sans clé et sans le dépôt du produit
- **THEN** la reconstruction aboutit et le site reconstruit se sert depuis ses seuls fichiers

#### Scenario: Le site reconstruit porte les mêmes pages que le site en ligne
- **WHEN** les pages du site reconstruit sont comparées à celles du site en ligne
- **THEN** chaque page en ligne a sa page reconstruite, avec les mêmes textes et les mêmes formulaires

#### Scenario: Le site reconstruit porte les mêmes images aux mêmes emplacements
- **WHEN** les pages du site reconstruit sont comparées à celles du site en ligne
- **THEN** chaque image en ligne figure dans la page reconstruite, au même emplacement, avec la même description et les mêmes dimensions

#### Scenario: Le site reconstruit a le même rendu
- **WHEN** une même page est ouverte en ligne et dans le site reconstruit, à la même largeur d'écran
- **THEN** les deux ont la même mise en page

#### Scenario: La sortie de l'épreuve est gardée
- **WHEN** l'épreuve est terminée
- **THEN** sa sortie, datée, est conservée hors du dépôt du produit et du dépôt du client
