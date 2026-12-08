## MODIFIED Requirements

### Requirement: Le contrôle d'instance refuse tout identifiant désigné de l'intégrateur

Le contrôle d'instance SHALL recevoir, à l'appel, la liste des identifiants de l'intégrateur à
proscrire (nom de compte, nom de domaine, adresse e-mail). Il échoue quand l'un d'eux figure dans un
fichier versionné du dépôt du client, quel qu'il soit, ou dans l'historique de ce dépôt : le nom ou
l'adresse de l'auteur d'un enregistrement, le nom ou l'adresse de la personne qui l'a posé, ou son
message. L'historique lu est celui de chaque branche du dépôt, la branche des images comprise. Le
contrôle ne modifie ni les fichiers ni l'historique. Cette liste n'est écrite dans aucun fichier du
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
