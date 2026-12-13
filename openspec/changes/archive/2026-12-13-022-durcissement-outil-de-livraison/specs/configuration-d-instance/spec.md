## ADDED Requirements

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

## MODIFIED Requirements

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

