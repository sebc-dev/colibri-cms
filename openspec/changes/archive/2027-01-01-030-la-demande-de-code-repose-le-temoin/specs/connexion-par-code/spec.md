## ADDED Requirements

### Requirement: Une demande de code aboutit même sans identifiant d'appareil

Toute soumission d'adresse traitée — sous le seuil de son origine, comptage disponible — SHALL poser
l'identifiant d'appareil dans sa réponse, pour la durée de vie d'un code : une valeur neuve s'il manquait,
la même valeur s'il était présent. Il est posé **quelle que soit l'adresse soumise**, connue ou non,
plafond atteint ou non, avec les mêmes attributs, et la demande SHALL être traitée avec lui. Une
soumission refusée par le seuil ou par une panne du comptage NE DOIT en poser aucun, et une soumission de
code n'en pose pas non plus.

#### Scenario: Une demande sans identifiant livre un code
- **WHEN** l'adresse autorisée est soumise sans identifiant d'appareil
- **THEN** la réponse pose un identifiant d'appareil neuf, qui dure au moins autant qu'un code
- **AND** un code est écrit, lié à cet identifiant, et son expédition est demandée à la plateforme

#### Scenario: Le code ainsi demandé ouvre la session
- **WHEN** le code reçu après une demande sans identifiant est recopié avec l'identifiant posé par la réponse
- **THEN** une session s'ouvre

#### Scenario: L'identifiant posé ne trahit pas l'adresse
- **WHEN** l'adresse autorisée, puis une adresse quelconque, sont soumises sans identifiant d'appareil
- **THEN** les deux réponses ont le même corps et les mêmes champs d'en-tête, attributs de l'identifiant compris, hors sa valeur, et toutes deux attendent le délai plancher
- **AND** l'adresse quelconque ne fait écrire aucun code ni demander aucune expédition

#### Scenario: Un identifiant présent est renouvelé
- **WHEN** une adresse, autorisée ou non, est soumise avec un identifiant d'appareil
- **THEN** la réponse repose le même identifiant, pour une durée entière

#### Scenario: Le plafond atteint s'annonce aussi sans identifiant
- **WHEN** le plafond est atteint et une adresse, autorisée ou non, est soumise sans identifiant d'appareil
- **THEN** l'écran annonce le plafond atteint et la réponse pose un identifiant d'appareil, identiquement pour les deux

#### Scenario: Une soumission refusée ne pose rien
- **WHEN** une adresse est soumise sans identifiant d'appareil au-delà du seuil de son origine, ou pendant une panne du comptage
- **THEN** la réponse ne pose aucun identifiant d'appareil
- **AND** aucun code n'est écrit

#### Scenario: Un code saisi sans identifiant reste refusé
- **WHEN** un code valide est soumis sans identifiant d'appareil
- **THEN** aucune session ne s'ouvre et le code n'est pas consommé
- **AND** la réponse ne pose aucun identifiant d'appareil

## MODIFIED Requirements

### Requirement: L'envoi d'un code à l'adresse autorisée

La soumission de l'adresse autorisée SHALL engendrer un code court, n'en conserver en base qu'une empreinte salée, et demander son expédition à la plateforme, depuis l'adresse d'expéditeur déclarée par l'instance et jamais depuis l'adresse autorisée ; toute autre adresse soumise n'écrit rien et ne demande rien. L'adresse soumise est reconnue sans tenir compte des majuscules ni des espaces en bord de saisie, et le message part à l'adresse autorisée telle qu'elle est enregistrée, jamais à la saisie. Un identifiant d'appareil est posé à l'affichage du formulaire, seulement s'il manque ; une demande de code traitée le pose ou le renouvelle à son tour.

#### Scenario: L'adresse autorisée fait écrire un code et demander son expédition
- **WHEN** l'adresse autorisée est soumise
- **THEN** un code est écrit
- **AND** son expédition est demandée à la plateforme

#### Scenario: Une majuscule dans l'adresse autorisée ne change rien
- **WHEN** l'adresse autorisée est soumise avec une ou plusieurs lettres en majuscule
- **THEN** un code est écrit
- **AND** son expédition est demandée vers l'adresse autorisée telle qu'elle est enregistrée

#### Scenario: Des espaces en bord de saisie ne changent rien
- **WHEN** l'adresse autorisée est soumise précédée ou suivie d'espaces
- **THEN** un code est écrit
- **AND** son expédition est demandée vers l'adresse autorisée telle qu'elle est enregistrée

#### Scenario: Une adresse enregistrée avec des majuscules est reconnue
- **WHEN** l'adresse autorisée est enregistrée avec des majuscules et qu'elle est soumise en minuscules
- **THEN** un code est écrit
- **AND** son expédition est demandée vers l'adresse autorisée telle qu'elle est enregistrée

#### Scenario: Toute autre adresse ne fait rien
- **WHEN** une adresse autre que l'adresse autorisée est soumise
- **THEN** aucun code n'est écrit
- **AND** aucune expédition n'est demandée

#### Scenario: Le code respecte sa forme
- **WHEN** un code est engendré
- **THEN** il fait huit signes d'un alphabet de trente-deux caractères sans confusables

#### Scenario: La base ne conserve qu'une empreinte salée
- **WHEN** un code a été écrit
- **THEN** le code tel qu'il a été engendré ne se retrouve pas en base
- **AND** seule une empreinte salée en est conservée

#### Scenario: L'identifiant d'appareil est posé à l'affichage
- **WHEN** l'écran de connexion est affiché
- **THEN** un identifiant d'appareil est posé s'il manque, et celui qui est déjà là reste intact
- **AND** la durée de vie de cet identifiant n'est pas plus courte que celle d'un code

#### Scenario: Le code porte l'identifiant d'appareil de sa demande
- **WHEN** un code est écrit à la suite d'une soumission
- **THEN** il porte l'identifiant d'appareil de la soumission qui l'a demandé

#### Scenario: Le message part en texte seul avec un objet fixe
- **WHEN** un message portant un code part vers l'adresse autorisée
- **THEN** il part en texte seul, sans HTML
- **AND** il porte un objet fixe posé par le produit

#### Scenario: Le message part depuis l'adresse d'expéditeur de l'instance
- **WHEN** un message portant un code part vers l'adresse autorisée
- **THEN** son expéditeur est l'adresse d'expéditeur déclarée par l'instance
- **AND** son expéditeur n'est jamais l'adresse autorisée

#### Scenario: Le message arrive dans la boîte de l'adresse autorisée
- **WHEN** l'adresse autorisée est soumise sur une instance livrée, dont l'acheminement d'e-mail est activé sur le domaine de l'adresse d'expéditeur
- **THEN** un message portant le code arrive dans la boîte de l'adresse autorisée

#### Scenario: Une instance sans adresse d'expéditeur valide ne se bâtit pas
- **WHEN** le fichier d'instance ne déclare pas d'adresse d'expéditeur, ou en déclare une qui n'est pas une adresse e-mail
- **THEN** la construction du site échoue en nommant le champ manquant ou invalide

#### Scenario: Le champ d'adresse demande le clavier d'adresse e-mail
- **WHEN** l'écran de connexion est affiché
- **THEN** le champ de l'adresse demande explicitement à l'appareil un clavier d'adresse e-mail

### Requirement: L'indiscernabilité des deux branches de soumission

Sur une soumission donnée, l'écran de connexion SHALL rendre la même réponse — même corps, mêmes champs d'en-tête, même moment — que l'adresse soumise soit l'adresse autorisée ou n'importe quelle autre. Seule exception : la valeur de l'identifiant d'appareil, tirée au hasard quand la demande arrive sans lui, et qui ne dépend pas de l'adresse. La réponse n'est rendue qu'au terme d'un délai plancher gelé en source, et l'expédition est remise à la plateforme après que la réponse est partie. Une expédition qui échoue est consignée dans les journaux de la plateforme, réservés à l'exploitation, sans que la réponse en soit changée.

#### Scenario: Le corps de réponse est identique pour les deux branches
- **WHEN** une même soumission est jouée pour l'adresse autorisée puis pour toute autre adresse
- **THEN** le corps de la réponse est identique dans les deux branches

#### Scenario: Les champs d'en-tête sont identiques pour les deux branches
- **WHEN** une même soumission est jouée pour l'adresse autorisée puis pour toute autre adresse
- **THEN** les champs d'en-tête de la réponse sont identiques dans les deux branches, hors la valeur d'un identifiant d'appareil tiré au hasard

#### Scenario: La réponse attend un délai plancher constant
- **WHEN** une soumission est reçue
- **THEN** la réponse n'est rendue qu'au terme d'un délai plancher
- **AND** ce délai est une constante des sources

#### Scenario: L'expédition est remise après le rendu
- **WHEN** une soumission de l'adresse autorisée est traitée
- **THEN** l'expédition est remise à la plateforme après que la réponse est rendue, jamais avant

#### Scenario: Une expédition qui échoue ne change rien
- **WHEN** l'expédition demandée échoue
- **THEN** ni le corps, ni les champs d'en-tête, ni le moment de la réponse ne changent

#### Scenario: Une expédition qui échoue est consignée pour l'exploitation
- **WHEN** l'expédition demandée échoue
- **THEN** une trace de l'échec est écrite dans les journaux de la plateforme
- **AND** cette trace ne porte pas le code

#### Scenario: Une expédition qui aboutit ne laisse aucune trace d'échec
- **WHEN** l'expédition demandée aboutit
- **THEN** aucune trace d'échec n'est écrite

#### Scenario: Une instance non semée se comporte de même
- **WHEN** aucune adresse autorisée n'est enregistrée et une adresse est soumise
- **THEN** la réponse reste la même — l'écran ne se comporte pas autrement

#### Scenario: Les temps de réponse ne distinguent pas les branches
- **WHEN** deux cents soumissions sont conduites hors plafond et hors seuil, les fenêtres du plafond et du seuil vidées entre les salves, sur l'adresse autorisée et sur d'autres adresses
- **THEN** les deux branches ne se laissent pas distinguer par leur temps de réponse
