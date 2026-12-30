# mise-a-jour-d-instance Specification

## Purpose
Faire passer une instance en service à une nouvelle version du produit par des gestes écrits et
outillés, identiques d'un client à l'autre, de sorte qu'aucun fichier propre à un client ne soit
nécessaire et que ni le contenu publié ni les brouillons de l'éditrice ne soient perdus (FR-105,
FR-106, SC-008).

## Requirements

### Requirement: Une instance en service reçoit une nouvelle version par la préparation rejouée

L'outil de livraison SHALL faire passer le dépôt d'une instance en service à une version plus
récente du produit par la préparation du dépôt, rejouée en désignant cette version. Les fichiers du
produit deviennent ceux de la version désignée : un fichier que cette version n'a plus disparaît, un
fichier qu'elle apporte apparaît. Le contenu du site et la branche des images NE DOIVENT PAS être
touchés. Aucun fichier propre au client n'est écrit ni exigé : après le passage, deux dépôts de
clients différents portés à la même version ne diffèrent que par leur fichier d'instance et leur
contenu. L'enregistrement posé porte l'identité neutre de la livraison et nomme la version
(FR-105, FR-106).

#### Scenario: Les fichiers du produit deviennent ceux de la nouvelle version
- **WHEN** la préparation est rejouée sur un dépôt déjà préparé, en désignant une version plus récente
- **THEN** le dépôt porte les fichiers de cette version
- **AND** un fichier du produit que cette version n'a plus n'y figure plus

#### Scenario: Le contenu du site est gardé tel quel
- **WHEN** la préparation est rejouée avec une version plus récente sur un dépôt dont l'éditrice a publié du contenu
- **THEN** chaque fichier du contenu du site est identique à ce qu'il était, octet pour octet
- **AND** le contenu de départ de la nouvelle version n'est pas posé

#### Scenario: La branche des images n'est pas touchée
- **WHEN** la préparation est rejouée avec une version plus récente
- **THEN** la branche des images porte les mêmes enregistrements qu'avant

#### Scenario: Deux instances portées à la même version ne diffèrent que par l'instance et le contenu
- **WHEN** les dépôts de deux clients sont portés à la même version
- **THEN** hors fichier d'instance et contenu du site, leurs fichiers sont identiques

#### Scenario: L'enregistrement du passage porte l'identité neutre et nomme la version
- **WHEN** la préparation est rejouée avec une version plus récente, sur un poste où une identité est réglée
- **THEN** l'enregistrement posé porte l'identité neutre de la livraison, comme auteur et comme personne qui l'a posé
- **AND** son message nomme la version posée

#### Scenario: Un dépôt porté à une nouvelle version passe le contrôle d'instance
- **WHEN** la préparation est rejouée avec une version plus récente, puis le contrôle d'instance lancé sur ce dépôt en désignant des identifiants qui n'y figurent pas
- **THEN** le contrôle rend « prêt »

### Requirement: Le fichier d'instance du dépôt est gardé quand aucun n'est désigné

Sur un dépôt déjà préparé, la préparation SHALL garder le fichier d'instance du dépôt quand aucun
fichier d'instance n'est désigné à l'appel. Elle le relit comme le fait la construction de la
version désignée : s'il n'est plus admis, elle s'arrête en nommant le champ en cause et ne modifie
pas le dépôt. Sur un dépôt vide, un fichier d'instance reste exigé (FR-105).

#### Scenario: Sans fichier désigné, celui du dépôt est gardé
- **WHEN** la préparation est rejouée avec une version plus récente, sans désigner de fichier d'instance
- **THEN** le fichier d'instance du dépôt est identique à ce qu'il était

#### Scenario: Un fichier d'instance que la version n'admet plus arrête le passage
- **WHEN** la préparation est rejouée sans désigner de fichier d'instance, et que celui du dépôt serait refusé par la construction
- **THEN** la préparation s'arrête en nommant le champ en cause
- **AND** le dépôt n'est pas modifié

#### Scenario: Un dépôt vide exige toujours un fichier d'instance
- **WHEN** la préparation est lancée sur un dépôt vide sans désigner de fichier d'instance
- **THEN** la préparation s'arrête en le disant
- **AND** le dépôt n'est pas modifié

### Requirement: Le dépôt d'un client dit la version du produit qu'il porte

La préparation SHALL inscrire dans le dépôt du client la version du produit qu'elle y pose, à un
emplacement fixe, lisible sans outil. Cette inscription ne porte que le nom de la version (FR-105).

#### Scenario: La version posée est inscrite dans le dépôt
- **WHEN** la préparation aboutit, sur un dépôt vide ou déjà préparé
- **THEN** le dépôt porte le nom de la version posée

#### Scenario: L'inscription suit la version
- **WHEN** la préparation est rejouée avec une version plus récente
- **THEN** le dépôt porte le nom de la nouvelle version, et plus celui de l'ancienne

### Requirement: Le passage refuse ce qui ferait reculer ou écraser un contenu récent

La préparation SHALL refuser, sans modifier le dépôt, une version qui n'est pas une suite de celle
que le dépôt porte, et un clone local en retard sur le dépôt du client. Elle NE DOIT jamais imposer
son enregistrement au dépôt du client contre un enregistrement qu'il a reçu entre-temps. Un dépôt
préparé avant que la version y soit inscrite est accepté, et la préparation dit que la version en
place n'est pas connue (FR-106).

#### Scenario: Une version plus ancienne que celle en place est refusée
- **WHEN** la préparation est rejouée en désignant une version antérieure à celle que le dépôt porte
- **THEN** la préparation s'arrête en nommant les deux versions
- **AND** le dépôt n'est pas modifié

#### Scenario: Une version en place inconnue du produit est refusée
- **WHEN** le dépôt porte le nom d'une version que le clone du produit ne connaît pas
- **THEN** la préparation s'arrête en nommant cette version
- **AND** le dépôt n'est pas modifié

#### Scenario: Un clone en retard sur le dépôt du client est refusé
- **WHEN** la préparation est rejouée sur un clone local auquel manque un enregistrement que le dépôt du client a reçu
- **THEN** la préparation s'arrête en disant que le clone n'est pas à jour
- **AND** le dépôt n'est pas modifié

#### Scenario: Un dépôt du client injoignable est un refus
- **WHEN** la préparation est rejouée sur un dépôt déjà préparé, et que le dépôt du client ne peut pas être interrogé
- **THEN** la préparation s'arrête en le disant, sans tenir le clone pour à jour

#### Scenario: Un dépôt préparé sans version inscrite est accepté
- **WHEN** la préparation est rejouée avec une version sur un dépôt préparé qui ne porte aucun nom de version
- **THEN** la préparation aboutit
- **AND** elle dit que la version en place n'était pas connue

#### Scenario: Une publication reçue entre-temps n'est pas écrasée
- **WHEN** le dépôt du client reçoit une publication de l'éditrice après que la préparation a été rejouée et avant l'envoi
- **THEN** l'envoi est refusé par le dépôt du client
- **AND** la publication de l'éditrice y figure toujours

### Requirement: Une mise à niveau de la base ne fait qu'ajouter

Toute mise à niveau de la base apportée par une version postérieure à la première version livrée
SHALL ne faire qu'ajouter : elle NE DOIT retirer ni renommer aucune table ni aucune colonne, ni
effacer de lignes, et toute colonne qu'elle ajoute accepte une ligne écrite sans elle. Un contrôle
du produit refuse une mise à niveau qui enfreint cette règle, en nommant le fichier et
l'instruction. Ainsi la version encore en ligne continue de lire et d'écrire sur une base déjà mise
à niveau, et une mise à niveau interrompue laisse une base que les deux versions savent lire
(FR-106).

#### Scenario: Une mise à niveau qui retire une table ou une colonne est refusée
- **WHEN** le contrôle lit une mise à niveau postérieure à la première version livrée qui retire une table ou une colonne
- **THEN** le contrôle échoue en nommant le fichier et l'instruction

#### Scenario: Une mise à niveau qui renomme une table ou une colonne est refusée
- **WHEN** le contrôle lit une mise à niveau postérieure à la première version livrée qui renomme une table ou une colonne
- **THEN** le contrôle échoue en nommant le fichier et l'instruction

#### Scenario: Une mise à niveau qui efface des lignes est refusée
- **WHEN** le contrôle lit une mise à niveau postérieure à la première version livrée qui efface des lignes
- **THEN** le contrôle échoue en nommant le fichier et l'instruction

#### Scenario: Une colonne ajoutée obligatoire et sans valeur par défaut est refusée
- **WHEN** le contrôle lit une mise à niveau qui ajoute une colonne obligatoire sans valeur par défaut
- **THEN** le contrôle échoue en nommant le fichier et la colonne

#### Scenario: Une mise à niveau qui ajoute passe le contrôle
- **WHEN** le contrôle lit une mise à niveau qui ajoute une table, un index, ou une colonne facultative ou dotée d'une valeur par défaut
- **THEN** le contrôle ne refuse rien

#### Scenario: Les mises à niveau de la première version livrée ne sont pas jugées
- **WHEN** le contrôle lit les mises à niveau que portait déjà la première version livrée
- **THEN** il ne refuse rien à leur titre

#### Scenario: Les mises à niveau du produit passent le contrôle
- **WHEN** le contrôle est joué sur les mises à niveau du produit
- **THEN** il ne refuse rien

### Requirement: Une nouvelle version relit sans perte ce qu'une version livrée a laissé

Pour chaque version livrée à un client, le produit SHALL garder un jeu figé de ce que cette version
laissait : une base garnie à son niveau, et le contenu de dépôt qu'elle écrivait. La version en
cours SHALL mettre cette base à niveau et relire ce jeu sans rien perdre : brouillons de page, de
réglage et de formulaire, contenu publié, images de la bibliothèque, demandes et leur suite,
adresse autorisée, moyen de reprise (FR-106, SC-008).

#### Scenario: Les brouillons survivent à la mise à niveau
- **WHEN** une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours
- **THEN** chaque brouillon de page, de réglage et de formulaire est lu par la version en cours avec la valeur qu'il avait

#### Scenario: Le contenu publié survit à la mise à niveau
- **WHEN** une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours
- **THEN** l'état publié de chaque page, de chaque réglage et de chaque formulaire est lu avec la valeur qu'il avait

#### Scenario: Les images de la bibliothèque survivent à la mise à niveau
- **WHEN** une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours
- **THEN** chaque image de la bibliothèque est retrouvée avec son nom d'origine, ses dimensions et sa description

#### Scenario: Les demandes et leur suite survivent à la mise à niveau
- **WHEN** une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours
- **THEN** chaque demande est retrouvée avec sa suite

#### Scenario: L'accès de l'éditrice survit à la mise à niveau
- **WHEN** une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours
- **THEN** l'adresse autorisée est la même
- **AND** le moyen de reprise est toujours accepté

#### Scenario: Le contenu de dépôt d'une version livrée est lu par la version en cours
- **WHEN** la version en cours lit le contenu de dépôt qu'une version livrée écrivait
- **THEN** chaque page, chaque réglage et chaque formulaire est lu sans refus, avec la valeur publiée

#### Scenario: Une base déjà à niveau n'est pas modifiée
- **WHEN** les mises à niveau de la version en cours sont rejouées sur une base déjà à son niveau
- **THEN** le jeu est relu à l'identique

### Requirement: La procédure place chaque geste du passage dans sa session

La procédure de livraison SHALL décrire le passage d'une instance à une nouvelle version, geste par
geste, en disant dans la session de qui chacun se fait. L'intégrateur n'y reçoit qu'un accès au
dépôt du client, donné par le client et retiré à la fin ; il NE DOIT recevoir aucun accès au compte
de la plateforme, et aucune clé n'est créée, lue ni transmise. La mise en ligne est celle de toute
publication : elle s'exécute dans le compte du client, sans geste de personne (FR-105, SC-012).

#### Scenario: La procédure attribue chaque geste à une session
- **WHEN** on lit le chapitre du passage à une nouvelle version
- **THEN** chaque geste y est attribué à la session du client ou à celle de l'intégrateur
- **AND** aucun geste ne demande à l'intégrateur un accès au compte de la plateforme

#### Scenario: La procédure dit quoi faire d'un envoi refusé
- **WHEN** on lit le chapitre du passage à une nouvelle version
- **THEN** il dit de reprendre le dépôt du client puis de rejouer la préparation quand l'envoi est refusé
- **AND** il n'indique nulle part d'imposer l'envoi

#### Scenario: La procédure finit par le retrait de l'accès
- **WHEN** on lit le chapitre du passage à une nouvelle version
- **THEN** son dernier geste est le retrait de l'accès de l'intégrateur au dépôt du client

### Requirement: Une instance réelle passe à une nouvelle version sans perte

Une instance en service SHALL passer à une nouvelle version étiquetée du produit sans que le
contenu publié ni les brouillons changent, sans fichier propre à son client, et sans que le site
cesse d'être servi. L'épreuve est jouée sur une instance réelle, livrée depuis une version
antérieure et dont les accès de l'intégrateur ont été retirés ; sa sortie est conservée et datée
(SC-008, FR-105, FR-106).

#### Scenario: La mise en ligne de la nouvelle version s'exécute dans le compte du client
- **WHEN** le dépôt du client reçoit l'enregistrement du passage
- **THEN** la commande de mise en ligne s'exécute dans le compte du client, sans geste de personne
- **AND** elle aboutit

#### Scenario: Le site reste servi pendant le passage
- **WHEN** une page publique est demandée pendant la mise en ligne de la nouvelle version
- **THEN** elle est servie

#### Scenario: Le contenu publié est le même après le passage
- **WHEN** les pages publiques relevées avant le passage sont demandées après
- **THEN** chacune porte les mêmes textes et les mêmes images aux mêmes emplacements

#### Scenario: Un brouillon en cours est retrouvé après le passage
- **WHEN** l'éditrice ouvre, après le passage, une page, un réglage et un formulaire qu'elle avait modifiés sans les publier
- **THEN** elle retrouve chaque brouillon tel qu'elle l'avait laissé

#### Scenario: Les demandes et leur suite sont retrouvées après le passage
- **WHEN** l'éditrice ouvre la liste des demandes après le passage
- **THEN** chaque demande y figure avec la suite qu'elle portait

#### Scenario: L'éditrice publie après le passage
- **WHEN** l'éditrice publie une modification après le passage
- **THEN** la modification est en ligne

#### Scenario: Le passage n'a demandé aucun fichier propre au client
- **WHEN** le passage est terminé
- **THEN** hors contenu du site et fichier d'instance, le dépôt du client ne porte que les fichiers de la version étiquetée

#### Scenario: La sortie de l'épreuve est conservée
- **WHEN** l'épreuve est terminée
- **THEN** sa sortie, datée, est conservée hors du dépôt du produit et du dépôt du client

### Requirement: Un clone en avance sur le dépôt du client est accepté

La préparation rejouée SHALL accepter un clone local qui porte le dernier enregistrement que le dépôt
du client a reçu, suivi d'enregistrements qui n'ont pas encore été envoyés. Elle SHALL refuser, en
disant que le clone n'est pas à jour et sans modifier le dépôt, un clone auquel manque un
enregistrement que le dépôt du client a reçu, que ce clone porte ou non des enregistrements à lui.
Elle NE DOIT PAS tenir un clone pour en avance quand elle n'a pas pu s'en assurer (FR-105, FR-106).

#### Scenario: Un clone en avance est accepté
- **WHEN** la préparation est rejouée sur un clone local dont le dernier enregistrement suit celui que le dépôt du client a reçu, sans avoir été envoyé
- **THEN** la préparation ne dit pas que le clone n'est pas à jour
- **AND** elle se poursuit

#### Scenario: Le rejeu promis après un arrêt sur la branche des images aboutit sur un clone en avance
- **WHEN** un passage a posé un nouvel enregistrement principal non envoyé puis s'est arrêté sur la branche des images, et que la même commande est rejouée
- **THEN** la préparation amorce la branche des images
- **AND** l'enregistrement principal est inchangé

#### Scenario: Un clone qui a divergé est refusé
- **WHEN** la préparation est rejouée sur un clone local qui porte un enregistrement non envoyé, et auquel manque un enregistrement que le dépôt du client a reçu
- **THEN** la préparation s'arrête en disant que le clone n'est pas à jour
- **AND** le dépôt n'est pas modifié

#### Scenario: Un clone qui ne connaît pas l'enregistrement du dépôt du client est refusé
- **WHEN** la préparation est rejouée sur un clone local qui ne connaît pas le dernier enregistrement que le dépôt du client a reçu
- **THEN** la préparation s'arrête en disant que le clone n'est pas à jour
- **AND** le dépôt n'est pas modifié
