# Configuration d'instance — Spécification

## Purpose

Faire tenir dans le seul fichier d'instance, avec le contenu, tout ce qui distingue le site d'un
client de celui d'un autre, et refuser avant la mise en service une instance incomplète, porteuse
d'un secret ou d'un identifiant de l'intégrateur (FR-098, FR-104, SC-013).

## Requirements

### Requirement: Le fichier d'instance est la seule différence entre deux instances

Hors du contenu du site, les fichiers versionnés du dépôt d'un client SHALL être identiques d'un client
à l'autre pour une même version du produit, à la seule exception du fichier d'instance. Ce sont ceux
de cette version, hors ce que la préparation du dépôt n'y dépose pas (capacité
`livraison-d-instance`). Les fichiers de
configuration de déploiement versionnés NE DOIVENT porter ni identifiant de compte, ni identifiant de
base, ni nom de domaine, ni adresse e-mail propre à une instance (FR-104).

#### Scenario: Deux instances ne diffèrent que par le fichier d'instance et le contenu
- **WHEN** le dépôt de deux clients est préparé depuis la même version du produit, avec deux fichiers d'instance différents
- **THEN** les deux dépôts ne diffèrent que par le fichier d'instance et par le contenu du site

#### Scenario: La configuration de déploiement versionnée ne porte aucune valeur d'instance
- **WHEN** les fichiers de configuration de déploiement versionnés du produit sont lus
- **THEN** ils ne portent ni identifiant de compte, ni identifiant de base, ni nom de domaine, ni adresse e-mail propre à une instance

### Requirement: Le fichier d'instance n'admet que des champs connus et bien formés

La construction du site SHALL s'arrêter, en nommant le champ en cause, quand le fichier d'instance
porte un champ que le produit ne connaît pas, ou un champ connu dont la valeur est mal formée. Les
champs connus sont : le nom de domaine, l'adresse d'expéditeur, le dépôt de publication et
l'identifiant du compte de la plateforme. Aucun d'eux n'est un secret. Seuls le nom de domaine et
l'adresse d'expéditeur sont exigés pour construire ; les deux autres peuvent manquer, et les gestes
qui en dépendent se refusent alors comme leurs capacités le disent déjà.

#### Scenario: Un champ inconnu arrête la construction
- **WHEN** le fichier d'instance porte un champ que le produit ne connaît pas
- **THEN** la construction s'arrête
- **AND** le message nomme le champ inconnu

#### Scenario: Un champ mal formé arrête la construction
- **WHEN** l'identifiant du compte, le dépôt de publication, le nom de domaine ou l'adresse d'expéditeur est présent mais mal formé
- **THEN** la construction s'arrête
- **AND** le message nomme le champ en cause

#### Scenario: Le champ de l'ancien test de présence humaine n'est plus admis
- **WHEN** le fichier d'instance porte encore la clé publique de l'ancien test de présence humaine
- **THEN** la construction s'arrête en nommant ce champ

#### Scenario: Les champs facultatifs peuvent manquer
- **WHEN** le fichier d'instance ne porte que le nom de domaine et l'adresse d'expéditeur, bien formés
- **THEN** la construction aboutit

### Requirement: La configuration de déploiement effective est dérivée du fichier d'instance

La construction SHALL produire une configuration de déploiement effective qui sert le nom de domaine
du fichier d'instance et n'ouvre aucune autre adresse publique. La base de l'instance y est rattachée
par son nom, le même pour toutes les instances : aucun identifiant de base n'est écrit, ni dans le
fichier d'instance, ni dans un fichier versionné.

#### Scenario: Le domaine passe dans la configuration effective
- **WHEN** le site est construit avec un fichier d'instance qui porte un nom de domaine
- **THEN** la configuration de déploiement effective sert ce nom de domaine

#### Scenario: Aucune autre adresse publique n'est ouverte
- **WHEN** le site est construit
- **THEN** la configuration de déploiement effective n'ouvre ni l'adresse par défaut de la plateforme ni des adresses d'aperçu

#### Scenario: La base est rattachée par son nom
- **WHEN** la configuration de déploiement effective est produite
- **THEN** elle désigne la base par son nom, sans identifiant

#### Scenario: Les liaisons du produit sont conservées
- **WHEN** la configuration de déploiement effective est dérivée
- **THEN** elle porte les mêmes liaisons que celle du produit, sans en ajouter ni en retirer

#### Scenario: Dériver deux fois donne le même résultat
- **WHEN** la dérivation est rejouée sur une configuration déjà dérivée
- **THEN** la configuration effective est inchangée

### Requirement: Le contrôle d'instance refuse une instance qui n'est pas prête

Le produit SHALL offrir un contrôle d'instance, à lancer sur le dépôt d'un client avant sa mise en
service. Il réussit seulement si le fichier d'instance porte ses quatre champs, bien formés, sans
valeur d'exemple du produit. Chaque refus nomme le champ ou le fichier en cause et dit pourquoi. Le
contrôle ne modifie rien.

#### Scenario: Une instance complète passe le contrôle
- **WHEN** le contrôle est lancé sur un dépôt dont le fichier d'instance porte ses quatre champs, bien formés et propres à l'instance
- **THEN** le contrôle réussit

#### Scenario: Un champ manquant est refusé
- **WHEN** le dépôt de publication ou l'identifiant du compte manque au fichier d'instance
- **THEN** le contrôle échoue en nommant le champ manquant

#### Scenario: Une valeur d'exemple restée en place est refusée
- **WHEN** le fichier d'instance porte encore le nom de domaine, l'adresse d'expéditeur ou l'identifiant de compte d'exemple du produit
- **THEN** le contrôle échoue en nommant le champ resté à sa valeur d'exemple

#### Scenario: L'adresse d'expéditeur hors du domaine de l'instance est refusée
- **WHEN** l'adresse d'expéditeur n'appartient ni au nom de domaine de l'instance ni à l'un de ses sous-domaines
- **THEN** le contrôle échoue en nommant l'adresse d'expéditeur

#### Scenario: Le contrôle ne modifie rien
- **WHEN** le contrôle est lancé, qu'il réussisse ou qu'il échoue
- **THEN** aucun fichier du dépôt n'est modifié

### Requirement: Le contrôle d'instance refuse tout identifiant désigné de l'intégrateur

Le contrôle d'instance SHALL recevoir, à l'appel, la liste des identifiants de l'intégrateur à
proscrire (nom de compte, nom de domaine, adresse e-mail). Il échoue quand l'un d'eux figure dans un
fichier versionné du dépôt du client, quel qu'il soit, ou dans l'historique de ce dépôt : le nom ou
l'adresse de l'auteur d'un enregistrement, le nom ou l'adresse de la personne qui l'a posé, son
message, ou le contenu d'une ancienne version d'un fichier, même retiré depuis. L'historique lu est
celui de chaque branche du dépôt, la branche des images comprise. Le contrôle ne modifie ni les
fichiers ni l'historique. Cette liste n'est écrite dans aucun fichier du
produit : le contrôle ne la lit que de son appel (FR-098, SC-013).

#### Scenario: Un identifiant de l'intégrateur dans le fichier d'instance est refusé
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et que le dépôt de publication du fichier d'instance le porte
- **THEN** le contrôle échoue en nommant le fichier d'instance et l'identifiant trouvé

#### Scenario: Un identifiant de l'intégrateur dans le contenu est refusé
- **WHEN** le contrôle est lancé en désignant un nom de domaine de l'intégrateur, et qu'un fichier du contenu le porte
- **THEN** le contrôle échoue en nommant ce fichier

#### Scenario: La casse ne masque pas un identifiant
- **WHEN** l'identifiant désigné figure dans le dépôt avec une autre casse
- **THEN** le contrôle échoue de la même façon

#### Scenario: Sans identifiant trouvé, ce point passe
- **WHEN** le contrôle est lancé en désignant des identifiants qui ne figurent nulle part dans le dépôt
- **THEN** aucun refus n'est émis à ce titre

#### Scenario: Un identifiant dans l'auteur d'un enregistrement est refusé
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et qu'un enregistrement de l'historique le porte dans le nom ou l'adresse de son auteur, ou de la personne qui l'a posé
- **THEN** le contrôle échoue en désignant cet enregistrement et l'identifiant trouvé

#### Scenario: Un identifiant dans le message d'un enregistrement est refusé
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et que le message d'un enregistrement de l'historique le porte
- **THEN** le contrôle échoue en désignant cet enregistrement et l'identifiant trouvé

#### Scenario: L'historique de la branche des images est lu aussi
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et que seul un enregistrement de la branche des images le porte
- **THEN** le contrôle échoue en désignant cet enregistrement

#### Scenario: Un identifiant dans une ancienne version d'un fichier est refusé
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, qu'un fichier l'a porté dans une version enregistrée, et qu'un enregistrement suivant l'en a retiré
- **THEN** le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version

#### Scenario: Un identifiant dans un fichier supprimé depuis est refusé
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et qu'un fichier qui le portait a été supprimé du dépôt par un enregistrement suivant
- **THEN** le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version

#### Scenario: Une ancienne version sur la branche des images est lue aussi
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, et que seule une ancienne version d'un fichier de la branche des images le porte
- **THEN** le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version

#### Scenario: La casse ne masque pas un identifiant dans l'historique
- **WHEN** l'identifiant désigné figure dans l'auteur d'un enregistrement avec une autre casse
- **THEN** le contrôle échoue de la même façon

#### Scenario: Un historique sans identifiant passe ce point
- **WHEN** le contrôle est lancé sur un dépôt dont chaque enregistrement porte l'identité neutre de la livraison, en désignant des identifiants qui ne figurent dans aucun enregistrement
- **THEN** aucun refus n'est émis au titre de l'historique

#### Scenario: Un historique illisible est un refus
- **WHEN** l'historique du dépôt ne peut pas être lu
- **THEN** le contrôle échoue en le disant, sans tenir l'historique pour propre

#### Scenario: Le contrôle ne modifie pas l'historique
- **WHEN** le contrôle est lancé, qu'il refuse ou non
- **THEN** aucun enregistrement n'est ajouté, retiré ni modifié dans le dépôt

### Requirement: Aucun secret ne figure dans le dépôt d'un client

Le contrôle d'instance SHALL échouer quand un fichier versionné du dépôt porte une valeur qui a la
forme d'une clé d'accès au dépôt ou à la plateforme, ou quand une ancienne version d'un fichier,
enregistrée dans l'historique de l'une des branches du dépôt, en porte une, même si un
enregistrement suivant l'a retirée. Le refus nomme le fichier, jamais la valeur. Ce contrôle
s'exerce que la liste des identifiants à proscrire soit donnée ou non.

#### Scenario: Une clé d'accès au dépôt dans un fichier est refusée
- **WHEN** un fichier versionné du dépôt porte une valeur de la forme d'une clé d'accès au dépôt
- **THEN** le contrôle échoue en nommant le fichier
- **AND** le message ne reproduit ni la valeur ni aucune partie d'elle

#### Scenario: Un dépôt sans clé passe ce point
- **WHEN** aucun fichier versionné ne porte de valeur de cette forme
- **THEN** aucun refus n'est émis à ce titre

#### Scenario: Une clé dans une ancienne version d'un fichier est refusée
- **WHEN** un fichier a porté une valeur de la forme d'une clé d'accès dans une version enregistrée, et qu'un enregistrement suivant l'en a retirée
- **THEN** le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version
- **AND** le message ne reproduit ni la valeur ni aucune partie d'elle

#### Scenario: Une clé ancienne est refusée sans liste à proscrire
- **WHEN** le contrôle est lancé sans désigner d'identifiant, sur un dépôt dont une ancienne version d'un fichier porte une valeur de la forme d'une clé d'accès
- **THEN** le contrôle échoue en nommant ce fichier

#### Scenario: Un historique sans clé passe ce point
- **WHEN** aucune version enregistrée d'aucun fichier ne porte de valeur de cette forme
- **THEN** aucun refus n'est émis au titre de l'historique

### Requirement: Le contrôle d'instance échoue quand un de ses points n'a pas pu être joué

Le contrôle d'instance SHALL ne jamais tenir pour passé un point qu'il n'a pas joué. Quand les
fichiers versionnés du dépôt, son historique ou les anciennes versions de ses fichiers n'ont pas pu
être contrôlés parce que le moyen de les lister ou de les lire manque, il échoue en nommant le point
non contrôlé, comme il le fait quand la lecture échoue. Il NE DOIT PAS rendre « prêt » dans ce cas,
et il ne modifie ni les fichiers ni l'historique (FR-098, SC-013).

#### Scenario: Sans moyen de lister les fichiers versionnés, le contrôle échoue
- **WHEN** le contrôle d'instance est joué sans le moyen de lister les fichiers versionnés du dépôt
- **THEN** le contrôle échoue en disant que les fichiers versionnés n'ont pas été contrôlés
- **AND** il ne rend pas « prêt », même si aucun autre point n'est refusé

#### Scenario: Sans moyen de lire les anciennes versions, le contrôle échoue
- **WHEN** le contrôle d'instance est joué sans le moyen de lire les anciennes versions des fichiers
- **THEN** le contrôle échoue en disant que les anciennes versions n'ont pas été contrôlées
- **AND** il ne rend pas « prêt », même si aucun autre point n'est refusé

#### Scenario: Sans moyen de lire l'historique, le contrôle échoue quand des identifiants sont désignés
- **WHEN** le contrôle d'instance est joué avec une liste d'identifiants à proscrire, sans le moyen de lire l'historique du dépôt
- **THEN** le contrôle échoue en disant que l'historique n'a pas été contrôlé

#### Scenario: Sans identifiant désigné, l'historique n'est pas exigé
- **WHEN** le contrôle d'instance est joué sans liste d'identifiants à proscrire et sans le moyen de lire l'historique du dépôt, les anciennes versions étant lisibles et sans clé
- **THEN** le contrôle ne refuse rien au titre de l'historique

#### Scenario: Un point non contrôlé ne masque pas les autres refus
- **WHEN** le contrôle d'instance est joué sans le moyen de lire les anciennes versions, sur un dépôt dont un fichier versionné porte un identifiant à proscrire
- **THEN** le contrôle échoue en nommant ce fichier et en disant que les anciennes versions n'ont pas été contrôlées

### Requirement: Une lecture incomplète de l'historique ou des anciennes versions est un refus

Le contrôle d'instance SHALL ne juger que ce qu'il a lu en entier. Un enregistrement de l'historique
auquel il manque des champs, une ancienne version attendue qui manque à la lecture, ou une lecture
qui s'arrête avant la dernière version attendue font échouer le contrôle, qui dit que l'historique
ou les anciennes versions n'ont pas pu être contrôlés. Il NE DOIT PAS juger un enregistrement
incomplet, ni tenir pour propre ce qu'il n'a pas lu. Une ancienne version dont le contenu est
binaire NE DOIT PAS décaler la lecture des versions qui la suivent (FR-098, SC-013).

#### Scenario: Un historique tronqué est un refus
- **WHEN** la lecture de l'historique rend un enregistrement auquel il manque des champs
- **THEN** le contrôle échoue en disant que l'historique n'a pas pu être contrôlé
- **AND** aucun enregistrement incomplet n'est jugé

#### Scenario: Une ancienne version manquante est un refus
- **WHEN** une ancienne version attendue manque à la lecture
- **THEN** le contrôle échoue en disant que les anciennes versions n'ont pas pu être contrôlées

#### Scenario: Une lecture coupée avant la fin est un refus
- **WHEN** la lecture des anciennes versions s'arrête avant la dernière version attendue
- **THEN** le contrôle échoue en disant que les anciennes versions n'ont pas pu être contrôlées

#### Scenario: Une ancienne version binaire ne décale pas la lecture
- **WHEN** le contrôle est lancé en désignant un identifiant de l'intégrateur, qu'une ancienne version est un fichier binaire, et qu'une autre ancienne version, lue après elle, porte cet identifiant
- **THEN** le contrôle échoue en nommant ce second fichier et en disant qu'il s'agit d'une ancienne version
