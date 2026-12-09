## ADDED Requirements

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
