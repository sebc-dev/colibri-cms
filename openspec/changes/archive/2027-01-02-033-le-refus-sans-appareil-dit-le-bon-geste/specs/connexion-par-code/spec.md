## MODIFIED Requirements

### Requirement: Le refus de code qui dit le geste à reprendre

Chaque code refusé SHALL indiquer lequel des trois gestes reprendre — retaper, demander un nouveau code, revenir sur l'appareil demandeur — le verdict tranchant à partir de l'état lu, sans filtrer les codes à la lecture. Un code est brûlé à la cinquième saisie fautive, et une nouvelle demande depuis un appareil annule le code précédent de ce seul appareil. Un code soumis sans identifiant d'appareil, ou avec un identifiant vide, ne peut pas être reconnu : il n'est pas cherché, et son refus SHALL inviter à demander un nouveau code, jamais à retaper. Ce refus ne dépend que de l'absence de l'identifiant : il est identique quel que soit le code soumis, qu'il existe ou non.

#### Scenario: Une saisie fautive invite à retaper
- **WHEN** un code fautif est saisi avec un identifiant d'appareil
- **THEN** l'écran invite à retaper
- **AND** aucune session ne s'ouvre

#### Scenario: La cinquième saisie fautive brûle le code
- **WHEN** un code reçoit une cinquième saisie fautive
- **THEN** il devient inutilisable pour toute présentation ultérieure
- **AND** l'écran invite à demander un nouveau code

#### Scenario: Un code d'un autre appareil invite à y revenir
- **WHEN** un code est présenté avec l'identifiant d'un appareil qui n'en a jamais demandé
- **THEN** l'écran invite à revenir sur l'appareil demandeur, jamais à en demander un nouveau

#### Scenario: Une nouvelle demande annule le code du seul appareil demandeur
- **WHEN** une nouvelle demande est faite depuis un appareil
- **THEN** le code précédent de cet appareil devient inutilisable
- **AND** un code demandé depuis un autre appareil reste utilisable

#### Scenario: Un code hors d'usage invite à en demander un nouveau
- **WHEN** un code expiré, déjà utilisé ou annulé est présenté
- **THEN** l'écran invite à demander un nouveau code, jamais à revenir sur un autre appareil

#### Scenario: Un code saisi sans identifiant invite à en demander un nouveau
- **WHEN** un code est soumis sans identifiant d'appareil, ou avec un identifiant vide
- **THEN** l'écran invite à demander un nouveau code, jamais à retaper ni à revenir sur un autre appareil
- **AND** aucune session ne s'ouvre et la réponse ne pose aucun identifiant d'appareil

#### Scenario: Le refus sans identifiant ne dit rien du code
- **WHEN** un code valide demandé depuis un autre appareil, puis un code qui n'existe pas, sont soumis sans identifiant d'appareil
- **THEN** les deux réponses ont le même statut, le même corps et les mêmes champs d'en-tête

#### Scenario: L'écran de saisie borne l'annonce à l'appareil
- **WHEN** l'écran de saisie est rendu
- **THEN** il annonce que seul le dernier code demandé depuis cet appareil permet d'entrer
- **AND** aucun terme de développeur ne paraît dans les textes de refus
