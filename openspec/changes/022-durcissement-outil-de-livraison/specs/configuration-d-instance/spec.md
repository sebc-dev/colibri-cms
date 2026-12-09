## ADDED Requirements

### Requirement: Le contrôle d'instance échoue quand un de ses points n'a pas pu être joué

Le contrôle d'instance SHALL ne jamais tenir pour passé un point qu'il n'a pas joué. Quand
l'historique du dépôt ou les anciennes versions de ses fichiers n'ont pas pu être contrôlés parce
que le moyen de les lire manque, il échoue en nommant le point non contrôlé, comme il le fait quand
la lecture échoue. Il NE DOIT PAS rendre « prêt » dans ce cas, et il ne modifie ni les fichiers ni
l'historique (FR-098, SC-013).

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
