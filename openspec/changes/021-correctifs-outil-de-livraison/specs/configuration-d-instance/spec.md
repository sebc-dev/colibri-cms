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
- **THEN** le contrôle échoue en nommant ce fichier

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
