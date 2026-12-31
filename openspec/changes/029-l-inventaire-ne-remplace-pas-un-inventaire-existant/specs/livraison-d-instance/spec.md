## ADDED Requirements

### Requirement: L'inventaire ne remplace jamais un inventaire existant

Le geste d'inventaire SHALL refuser d'écrire quand l'emplacement désigné porte déjà une entrée au nom
du fichier daté qu'il s'apprête à écrire. Le refus SHALL nommer l'emplacement et le fichier, dire
qu'il n'est pas remplacé, et dire de le renommer ou de le retirer avant de relancer. Quand l'entrée
est déjà là au lancement, le refus SHALL être dit avant toute lecture de la plateforme. Le geste NE
DOIT PAS remplacer un fichier apparu entre ce contrôle et l'écriture (FR-104).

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
