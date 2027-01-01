## ADDED Requirements

### Requirement: Le dossier décrit la connexion à l'administration

Le dossier SHALL dire comment l'éditrice entre dans son administration : où l'ouvrir, quelle adresse
saisir, et quoi faire du code reçu. Il MUST dire la durée de validité du code, l'appareil et le
navigateur où il se recopie, le nombre de codes par heure, et que l'écran répond de la même façon que
l'adresse soit la bonne ou non. Ce texte MUST être écrit avec les mots de l'éditrice, sans terme de
développeur, et MUST rester d'accord avec ce que le produit applique.

#### Scenario: La connexion est décrite avec ses limites
- **WHEN** on lit la procédure de publication du dossier
- **THEN** elle dit, avant les étapes de publication, comment demander le code et le recopier, qu'il est valable quinze minutes sur l'appareil et le navigateur qui l'ont demandé, que cinq codes au plus partent par heure, et qu'une faute de frappe dans l'adresse ne se voit pas à l'écran

## MODIFIED Requirements

### Requirement: La fiche de l'instance recense les comptes et leur dépendance à la boîte de l'adresse autorisée

La fiche à remplir SHALL recevoir, pour une instance : l'adresse du site et celle de son
administration, chacune en entier ; le dépôt du site ; chaque compte ouvert pour elle, son
fournisseur, le nom qui le désigne chez ce fournisseur et le nom au titre duquel il est ouvert ; les
comptes dont la récupération dépend de la boîte de l'adresse autorisée. Elle MUST dire pourquoi elle
demande cette dépendance, et quoi faire d'un compte qui en dépend. Elle MUST dire, à côté de chaque
compte, où lire ce que la ligne attend, et prévoir le nom de domaine enregistré chez la plateforme.
Elle s'adresse au client : elle MUST NOT porter d'introduction, ni de consigne de livraison ou de
garde destinée à la personne qui la remplit. Ce qu'une autre ligne attend (un nom, « oui » ou
« non ») MAY être dit à côté d'elle. Elle MUST NOT demander la valeur ni le lieu de rangement d'aucun
identifiant, code de secours compris. L'adresse autorisée et le nom d'un compte n'en sont pas : ils
désignent un compte, ils ne l'ouvrent pas. La fiche remplie MUST NOT être versée dans un dépôt.

#### Scenario: La fiche demande chaque compte et son titulaire
- **WHEN** on lit la fiche à remplir
- **THEN** elle demande, pour le compte de la plateforme, le compte du dépôt, le nom de domaine et la boîte de l'adresse autorisée, le nom au titre duquel chacun est ouvert

#### Scenario: La fiche demande les deux adresses en entier
- **WHEN** on lit la fiche à remplir
- **THEN** elle demande l'adresse du site et l'adresse de l'administration, chacune sur sa ligne à remplir, sans demander d'en composer une

#### Scenario: La fiche ne demande aucun lieu de rangement
- **WHEN** on lit la fiche à remplir
- **THEN** elle ne demande ni la valeur ni le lieu de rangement d'aucune clé, d'aucun mot de passe ni du code de secours

#### Scenario: La fiche n'a pas d'introduction adressée à la personne qui la remplit
- **WHEN** on lit la fiche à remplir
- **THEN** elle commence par ce qu'elle fait remplir, sans texte adressé à la personne qui la remplit

#### Scenario: La fiche dit pourquoi elle demande ce qui dépend de la boîte de l'adresse autorisée
- **WHEN** on lit la fiche à remplir
- **THEN** elle explique qu'un compte récupéré par la boîte de l'adresse autorisée se perd avec elle, puis demande, pour le compte de la plateforme, le compte du dépôt et le nom de domaine, s'il se récupère par elle

#### Scenario: La fiche dit avec quoi remplir chaque ligne de compte
- **WHEN** on lit la table des comptes de la fiche à remplir
- **THEN** chaque compte porte, sur sa ligne, l'endroit où lire la réponse

#### Scenario: La fiche dit chez quel fournisseur est chaque compte
- **WHEN** on lit la table des comptes de la fiche à remplir
- **THEN** elle nomme le fournisseur de la plateforme et celui du dépôt, et demande celui du nom de domaine et celui de la boîte de l'adresse autorisée

#### Scenario: Deux comptes au même titulaire se distinguent
- **WHEN** deux comptes de la fiche sont ouverts au même nom
- **THEN** la fiche demande pour chacun le nom qui le désigne chez son fournisseur, et dit que ce nom désigne le compte à ouvrir

#### Scenario: Un nom de domaine enregistré chez la plateforme a sa réponse
- **WHEN** le nom de domaine est enregistré chez la plateforme
- **THEN** la ligne du nom de domaine dit quoi écrire pour que les deux lignes se lisent comme un seul compte

#### Scenario: La fiche dit quoi faire d'un compte qui dépend de la boîte de l'adresse autorisée
- **WHEN** une réponse à la dépendance est « oui »
- **THEN** la fiche dit comment rattacher ce compte à une autre boîte, et par quel compte commencer

#### Scenario: La fiche nomme le dépôt du site
- **WHEN** on lit la fiche à remplir
- **THEN** elle demande le dépôt du site sur une ligne à remplir, et la procédure de redéploiement désigne par cette ligne le dépôt que la clé neuve doit viser

### Requirement: Le dossier porte la procédure de redéploiement

Le dossier SHALL porter une procédure qui remet l'instance en ligne depuis les seuls comptes du
client. Elle MUST couvrir trois situations, de la plus légère à la plus lourde : relancer la mise en
ligne de la version que le dépôt porte ; remplacer une clé qui n'est plus acceptée ; refaire le
raccordement du dépôt et la base quand ils n'existent plus. Aucun geste MUST NOT exiger un compte,
une clé ou une intervention de l'intégrateur. Elle MUST dire ce que chaque situation fait perdre, où
se trouve le geste qui relance une construction, et quoi faire de l'ancienne clé quand une neuve la
remplace.

#### Scenario: Chaque geste du redéploiement se joue avec les accès du client
- **WHEN** on lit la procédure de redéploiement
- **THEN** chaque geste ne demande que le compte de la plateforme du client, son dépôt et des outils que la procédure nomme

#### Scenario: La procédure dit comment remplacer une clé qui n'est plus acceptée
- **WHEN** on lit la procédure de redéploiement
- **THEN** elle dit à quoi se reconnaît une clé du dépôt qui n'est plus acceptée, qu'elle se retire d'elle-même après un an sans usage, et comment en poser une neuve dans une session du client

#### Scenario: La procédure dit ce qu'une base refaite fait perdre
- **WHEN** on lit la procédure de redéploiement
- **THEN** elle dit qu'une base refaite perd les brouillons, la liste des demandes et l'adresse autorisée, et que le contenu publié et les images sont gardés par le dépôt

#### Scenario: La procédure dit où relancer une construction
- **WHEN** on lit la première situation de la procédure de redéploiement
- **THEN** elle dit que « Retry build » s'atteint en ouvrant la ligne de la construction ou par le menu à trois points de cette ligne, et qu'il est proposé aussi sur une construction réussie

#### Scenario: L'ancienne clé est supprimée une fois la neuve éprouvée
- **WHEN** on suit le remplacement de la clé du dépôt jusqu'à son dernier geste
- **THEN** la procédure dit que l'ancienne clé reste valable tant qu'elle n'est pas supprimée, et la fait supprimer après une publication réussie

### Requirement: Le dossier porte la procédure de réétablissement

Le dossier SHALL porter une procédure qui rend l'administration à l'éditrice quand elle a perdu sa
boîte e-mail et son code de secours : inscrire une nouvelle adresse autorisée, fermer les sessions
ouvertes, retirer l'ancien code de secours, puis faire créer un nouveau code par l'éditrice. Elle
MUST se jouer depuis le seul compte de la plateforme du client. Elle MUST NOT permettre de retrouver
l'ancien code de secours, ni en faire créer un par une autre personne que l'éditrice. Les commandes
qu'elle donne MUST produire l'effet annoncé sur la base du produit. Elle MUST faire relever l'adresse
en place avant de l'effacer, dire quoi vérifier et quoi faire quand un message attendu n'arrive pas,
et décrire le retour à une adresse déjà vérifiée.

#### Scenario: Chaque geste du réétablissement se joue depuis le compte du client
- **WHEN** on lit la procédure de réétablissement
- **THEN** chaque geste ne demande que le compte de la plateforme du client et la nouvelle boîte de l'éditrice

#### Scenario: Après le réétablissement, la nouvelle adresse ouvre l'administration
- **WHEN** les commandes de la procédure sont jouées sur une base dont une autre adresse était autorisée
- **THEN** la nouvelle adresse est la seule adresse autorisée, et une demande de code pour elle aboutit

#### Scenario: Après le réétablissement, l'ancienne adresse n'ouvre plus rien
- **WHEN** les commandes de la procédure sont jouées sur une base dont une autre adresse était autorisée
- **THEN** l'ancienne adresse n'est plus autorisée et aucune session ouverte avant ne reste valable

#### Scenario: Après le réétablissement, l'ancien code de secours est refusé
- **WHEN** les commandes de la procédure sont jouées sur une base qui portait un code de secours
- **THEN** l'ancien code de secours est refusé, et l'écran « Code de secours » propose d'en créer un

#### Scenario: La procédure ne redonne jamais l'ancien code
- **WHEN** on lit la procédure de réétablissement
- **THEN** aucun de ses gestes ne lit, n'affiche ni ne transmet un code de secours

#### Scenario: Un remplacement d'adresse resté en cours ne survit pas au réétablissement
- **WHEN** les commandes de la procédure sont jouées sur une base où un remplacement d'adresse était en cours
- **THEN** ce remplacement est abandonné et aucun de ses codes ne reste valable

#### Scenario: Une adresse déjà vérifiée ne fait attendre aucun lien
- **WHEN** la nouvelle adresse est déjà marquée comme vérifiée parmi les adresses de destination du compte
- **THEN** la procédure dit comment le constater, qu'aucun lien n'est à attendre, et de passer au geste suivant

#### Scenario: L'adresse en place est relevée avant d'être effacée
- **WHEN** on suit la procédure de réétablissement
- **THEN** elle fait lire et noter l'adresse en place avant le bloc de commandes qui l'efface

#### Scenario: La procédure dit quoi faire quand le code de connexion n'arrive pas
- **WHEN** le code de connexion n'arrive pas dans la nouvelle boîte
- **THEN** la procédure fait vérifier l'adresse saisie, les indésirables, la marque de l'adresse de destination, la liaison d'envoi et le journal, et dit quoi faire si rien n'explique l'absence

#### Scenario: Le retour à une adresse déjà vérifiée est décrit
- **WHEN** l'éditrice doit revenir à une adresse déjà vérifiée et n'entre plus dans l'administration
- **THEN** la procédure dit quels gestes rejouer, lequel se saute, et qu'un nouveau code de secours est à créer
