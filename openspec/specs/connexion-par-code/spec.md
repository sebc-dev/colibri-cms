# Connexion par code — Spécification

## Purpose

Cette capacité ouvre l'administration à la seule éditrice, sans mot de passe ni compte à créer : elle saisit l'adresse autorisée qu'elle utilise déjà, reçoit un code court dans sa boîte, le recopie sur le même appareil et se retrouve dans son administration — tout en refusant à un inconnu d'apprendre quelle adresse ouvre l'instance ou de noyer cette boîte.

## Requirements

### Requirement: La porte de l'administration et son accueil

Toute route d'administration demandée sans session valide SHALL être refusée et renvoyée vers l'écran de connexion ; l'écran de connexion et l'écran de saisie du code de secours, eux, SHALL rester servis avec ou sans session, car ce ne sont pas des routes d'administration (le garde de session est tenu par l'import, ADR-0007). L'accueil, derrière la garde, ne présente rien de lui-même : il SHALL mener à « Mes pages », de sorte que l'éditrice n'arrive jamais sur un écran sans suite.

#### Scenario: L'accueil sans session renvoie vers la connexion
- **WHEN** l'accueil `/admin/` est demandé sans cookie de session valide
- **THEN** la réponse est un renvoi vers l'écran de connexion
- **AND** le contenu de l'accueil n'est jamais rendu

#### Scenario: L'écran de connexion se sert dans les deux cas
- **WHEN** l'écran de connexion est demandé avec ou sans cookie de session
- **THEN** il se rend dans les deux cas
- **AND** il porte son champ d'adresse

#### Scenario: L'écran de saisie du code de secours se sert dans les deux cas
- **WHEN** l'écran de saisie du code de secours est demandé avec ou sans cookie de session
- **THEN** il se rend dans les deux cas
- **AND** il porte son champ de code

#### Scenario: Un chemin inconnu ne laisse rien voir
- **WHEN** un chemin inconnu sous `/admin/` est demandé
- **THEN** la réponse est un refus
- **AND** rien de l'administration n'est laissé voir

#### Scenario: L'accueil mène à « Mes pages »
- **WHEN** l'accueil `/admin/` est demandé avec une session valide
- **THEN** la réponse est un renvoi vers l'écran « Mes pages »
- **AND** aucun contenu propre à l'accueil n'est rendu

### Requirement: La politique de sécurité sur toute réponse d'administration

Les trois formes de réponse de l'administration — l'écran servi, le renvoi vers la connexion, le chemin inconnu — SHALL porter la même politique de sécurité stricte, posée par un porteur unique inscrit depuis la configuration Astro (ADR-0008). C'est, avec l'échappement, l'une des deux seules parades au script injecté dans un écran d'administration, et aucune forme de réponse ne peut rester à découvert.

#### Scenario: L'écran servi porte la politique stricte
- **WHEN** l'écran de connexion est servi
- **THEN** la réponse porte la politique de sécurité de contenu, le refus de reniflage de type, une politique de référent et le refus d'être mis en cadre

#### Scenario: Le renvoi porte les mêmes champs
- **WHEN** le garde rend un renvoi vers l'écran de connexion
- **THEN** la réponse porte exactement les mêmes champs d'en-tête, aux mêmes valeurs, que l'écran servi

#### Scenario: Le chemin inconnu porte les mêmes champs
- **WHEN** un chemin inconnu sous `/admin/` est rendu
- **THEN** la réponse porte exactement les mêmes champs d'en-tête, aux mêmes valeurs, que l'écran servi

#### Scenario: La politique ne relâche aucune source
- **WHEN** une réponse d'administration est rendue
- **THEN** sa politique de sécurité de contenu ne porte ni `unsafe-inline`, ni `unsafe-eval`, ni aucune source tierce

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

### Requirement: Le plafond de cinq messages par heure glissante

Au plus cinq codes SHALL être écrits par heure glissante, afin de protéger d'abord la boîte de la cliente. Le plafond compte les codes écrits, jamais les expéditions abouties, et son épreuve est indivisible de l'écriture du code. Le plafond atteint s'annonce à l'écran, identiquement quelle que soit l'adresse soumise.

#### Scenario: Le sixième code de l'heure n'est pas écrit
- **WHEN** un sixième code est demandé dans une même heure glissante
- **THEN** il n'est pas écrit
- **AND** rien n'est demandé à la plateforme

#### Scenario: Le plafond compte les codes écrits
- **WHEN** le plafond est évalué
- **THEN** il compte les codes écrits dans l'heure, jamais les expéditions abouties

#### Scenario: Une ligne morte reste comptée jusqu'à sortir de l'heure
- **WHEN** un code a été annulé ou brûlé mais n'est pas encore sorti de l'heure
- **THEN** il reste compté par le plafond

#### Scenario: Une ligne sortie de l'heure libère une place
- **WHEN** un code sort de l'heure glissante
- **THEN** il cesse d'être compté
- **AND** une nouvelle soumission redevient possible

#### Scenario: L'épreuve du plafond est indivisible de l'écriture
- **WHEN** deux soumissions concurrentes atteignent le point d'entrée alors que cinq codes sont déjà écrits dans l'heure
- **THEN** elles n'écrivent pas un sixième code

#### Scenario: Le plafond atteint s'annonce identiquement
- **WHEN** le plafond est atteint et une adresse est soumise
- **THEN** l'écran annonce le plafond atteint, identiquement pour l'adresse autorisée et pour toute autre
- **AND** aucun terme de développeur ne paraît dans l'annonce

### Requirement: L'ouverture de session par le code recopié, jusqu'à « Mes pages »

Un code recopié sur l'appareil qui l'a demandé, une seule fois et dans les quinze minutes, SHALL ouvrir une session opaque en base et renvoyer vers l'accueil. La saisie se normalise, et le cookie ne porte rien qui se lise.

#### Scenario: Le code recopié ouvre la session
- **WHEN** le code est recopié sur l'appareil qui l'a demandé, dans les quinze minutes
- **THEN** une session s'ouvre
- **AND** la réponse renvoie vers l'accueil

#### Scenario: L'ouverture de session conduit à « Mes pages »
- **WHEN** la session vient de s'ouvrir et l'éditrice suit le renvoi vers l'accueil
- **THEN** elle arrive sur l'écran « Mes pages »
- **AND** elle ne traverse aucun écran sans suite

#### Scenario: La saisie est normalisée
- **WHEN** le code est saisi avec des majuscules, des séparateurs ou des confusables
- **THEN** la casse est indifférente, les séparateurs sont ignorés et les confusables sont ramenés à leur signe

#### Scenario: Le même code ne s'utilise pas deux fois
- **WHEN** un code déjà utilisé est présenté une seconde fois
- **THEN** il n'ouvre pas de session

#### Scenario: Un code trop vieux n'ouvre pas de session
- **WHEN** un code est présenté au-delà de quinze minutes après sa demande
- **THEN** il n'ouvre pas de session

#### Scenario: Le cookie de session est verrouillé et opaque
- **WHEN** une session s'ouvre
- **THEN** le cookie porte le préfixe `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict` et `Path=/`
- **AND** rien de la session ne se lit dans le cookie

#### Scenario: L'écran de saisie dit la durée de validité
- **WHEN** l'écran de saisie du code est rendu
- **THEN** il dit combien de temps le code reste bon
- **AND** aucun terme de développeur n'y paraît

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

### Requirement: La fin de session automatique

Une session SHALL se fermer après sept jours sans usage, et après trente jours quoi qu'il arrive. L'échéance glissante se rafraîchit sans écrire en base à chaque requête (ADR-0001), et rien ne compte les sessions simultanées. Elles coexistent et expirent d'elles-mêmes, sauf celle que l'éditrice ferme en se déconnectant, et sauf dans deux cas : quand le code de secours est créé, remplacé ou employé (capacité `moyen-de-reprise`, FR-012), et quand l'adresse autorisée est remplacée (capacité `remplacement-adresse-autorisee`, FR-013). Toutes les sessions sont alors fermées, hormis celle qui a fait le geste ou que le code de secours vient d'ouvrir.

#### Scenario: Sept jours sans usage ferment la session
- **WHEN** une session est restée sept jours sans usage
- **THEN** elle ne donne plus accès à l'accueil
- **AND** la demande est renvoyée vers l'écran de connexion

#### Scenario: Trente jours ferment la session quoi qu'il arrive
- **WHEN** une session dépasse trente jours, même utilisée chaque jour depuis son ouverture
- **THEN** elle ne donne plus accès

#### Scenario: Un usage dans la fenêtre repousse l'échéance
- **WHEN** une session est utilisée à l'intérieur de la fenêtre des sept jours
- **THEN** l'échéance des sept jours est repoussée

#### Scenario: Le rafraîchissement n'écrit pas à chaque requête
- **WHEN** une session est utilisée requête après requête
- **THEN** le rafraîchissement de l'échéance n'écrit pas en base à chaque requête

#### Scenario: Les sessions simultanées coexistent
- **WHEN** plusieurs sessions sont ouvertes en même temps, que le code de secours n'est ni créé, ni remplacé, ni employé, que l'adresse autorisée n'est pas remplacée, et que l'éditrice ne se déconnecte pas
- **THEN** elles coexistent sans que rien ne les compte ni ne les ferme

#### Scenario: Le code de secours ferme les autres sessions
- **WHEN** plusieurs sessions sont ouvertes, puis que le code de secours est créé, remplacé ou employé
- **THEN** seule reste ouverte la session qui a fait le geste, ou celle que le code vient d'ouvrir

#### Scenario: Le remplacement de l'adresse ferme les autres sessions
- **WHEN** plusieurs sessions sont ouvertes, puis que l'adresse autorisée est remplacée
- **THEN** seule reste ouverte la session qui a fait le remplacement

### Requirement: Le seuil de vingt tentatives par origine

Au-delà de **20 tentatives de connexion par heure** depuis une même origine (FR-007, seuil et fenêtre de
la capacité `seuil-par-origine`), l'écran de connexion SHALL refuser la tentative. Toute soumission compte
comme une tentative : celle d'une adresse comme celle d'un code. Une tentative refusée NE DOIT écrire aucun
code, n'en vérifier aucun, n'ouvrir aucune session et n'envoyer aucun message. Le refus DOIT s'annoncer à
l'écran, sans terme de développeur, **identiquement quelle que soit l'adresse ou le code soumis** — ni le
texte, ni les champs d'en-tête, ni le délai de la réponse ne dépendent de ce qui a été soumis : la
soumission d'une adresse refusée respecte le même délai plancher que toute soumission d'adresse. Le seuil
d'une origine NE DOIT pas toucher les autres origines, et le plafond de cinq messages par heure reste
inchangé. Une tentative que la base ne permet pas de compter DOIT être refusée de même : aucun code écrit
ni vérifié, aucune session, aucun message. Elle s'annonce par son propre message, sans terme de
développeur, qui dit que la connexion n'a pas pu se faire et invite à réessayer dans quelques instants —
jamais par l'annonce du seuil ni par une attente d'une heure —, lui aussi identiquement quelle que soit
l'adresse ou le code soumis, au terme du même délai plancher.

#### Scenario: La vingt-et-unième tentative est refusée
- **WHEN** une même origine soumet vingt et une fois l'écran de connexion dans la même heure, adresses et codes mêlés
- **THEN** les vingt premières soumissions sont traitées, la vingt-et-unième est refusée et l'écran l'annonce

#### Scenario: Une tentative refusée n'écrit rien et n'ouvre rien
- **WHEN** au-delà du seuil de son origine, une soumission porte l'adresse autorisée, puis une autre porte un code valide
- **THEN** aucun code n'est écrit, aucun message n'est envoyé, le code valide n'est ni consommé ni accepté, et aucune session ne s'ouvre

#### Scenario: Le refus s'annonce identiquement pour toute adresse
- **WHEN** au-delà du seuil de son origine, une soumission porte l'adresse autorisée, et une autre une adresse quelconque
- **THEN** les deux réponses portent le même texte et les mêmes champs d'en-tête, et leurs délais ne se laissent pas distinguer

#### Scenario: Une autre origine se connecte normalement
- **WHEN** une origine a atteint le seuil, et que l'éditrice soumet l'adresse autorisée depuis une autre origine dans la même heure
- **THEN** un code est écrit et envoyé à l'adresse autorisée, comme sans seuil

#### Scenario: Aucun terme de développeur dans l'annonce
- **WHEN** l'écran annonce que le seuil de l'origine est atteint
- **THEN** aucun terme de développeur n'y paraît (FR-117)

#### Scenario: Une panne du comptage refuse sans annoncer le seuil
- **WHEN** la base refuse de compter une soumission portant l'adresse autorisée, puis une autre portant un code valide
- **THEN** aucun code n'est écrit, aucun message n'est envoyé, le code valide n'est ni consommé ni accepté, aucune session ne s'ouvre, et l'écran dit que la connexion n'a pas pu se faire, sans annoncer le seuil

#### Scenario: La panne s'annonce identiquement pour toute adresse
- **WHEN** la base refuse de compter une soumission portant l'adresse autorisée, et une autre portant une adresse quelconque
- **THEN** les deux réponses portent le même texte et les mêmes champs d'en-tête, et toutes deux attendent le délai plancher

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

### Requirement: L'éditrice peut se déconnecter

Tout écran servi dans le cadre de l'administration SHALL offrir un geste « Se déconnecter », après les
rubriques, dans la barre latérale comme dans le tiroir. Le geste DOIT fonctionner sans script. Il ferme la
session de ce navigateur : la session DOIT cesser d'exister sur le serveur, son témoin DOIT être effacé du
navigateur, et l'écran de connexion s'affiche. Les autres sessions NE DOIVENT PAS être touchées. Sans
session ouverte, le geste mène de même à l'écran de connexion, sans erreur. Seul l'envoi du geste depuis
l'administration ferme une session : ni l'ouverture de son adresse, ni une demande venue d'un autre site NE
DOIT le faire. Les écrans servis sans session n'offrent pas le geste.

Aucun écran gardé NE DOIT être conservé par le navigateur : après la déconnexion, le retour en arrière n'en
remontre aucun. Si la session ne peut pas être fermée, l'administration SHALL le dire en une phrase simple et
offrir de recommencer ; le témoin de session n'est alors pas effacé.

#### Scenario: Se déconnecter ferme la session et mène à la connexion
- **WHEN** l'éditrice, en session, actionne « Se déconnecter »
- **THEN** sa session n'existe plus sur le serveur
- **AND** elle est renvoyée vers l'écran de connexion

#### Scenario: Le témoin de session est effacé du navigateur
- **WHEN** l'éditrice, en session, actionne « Se déconnecter »
- **THEN** la réponse efface le témoin de session, avec les mêmes attributs que ceux de sa pose

#### Scenario: L'ancien témoin de session ne rouvre rien
- **WHEN** le témoin d'une session fermée par ce geste est présenté de nouveau
- **THEN** un écran gardé renvoie vers l'écran de connexion, et une écriture est refusée

#### Scenario: Après déconnexion, un écran gardé n'est pas resservi depuis le cache
- **WHEN** l'éditrice se déconnecte, puis revient en arrière dans son navigateur
- **THEN** l'écran gardé est redemandé au serveur, qui renvoie vers l'écran de connexion
- **AND** la réponse de tout écran gardé interdit au navigateur de la conserver

#### Scenario: Une déconnexion qui échoue se dit et se recommence
- **WHEN** l'éditrice actionne « Se déconnecter » et que la base ne permet pas de fermer la session
- **THEN** un écran dit, sans terme de développeur, que la déconnexion n'a pas pu se faire, et offre de recommencer
- **AND** le témoin de session n'est pas effacé

#### Scenario: Une panne passagère ne condamne pas le geste
- **WHEN** la base est injoignable au premier accès, puis répond de nouveau
- **THEN** le geste refait ferme la session

#### Scenario: Les autres sessions restent ouvertes
- **WHEN** deux sessions sont ouvertes et l'éditrice se déconnecte de l'une
- **THEN** l'autre donne toujours accès à l'administration

#### Scenario: Se déconnecter sans session ouverte
- **WHEN** le geste est envoyé sans session, ou avec une session expirée
- **THEN** la réponse renvoie vers l'écran de connexion, sans erreur

#### Scenario: Ouvrir l'adresse du geste ne déconnecte pas
- **WHEN** l'adresse du geste est ouverte comme une page, en session
- **THEN** la session reste ouverte et son témoin n'est pas effacé

#### Scenario: Une demande venue d'un autre site ne déconnecte pas
- **WHEN** le geste est envoyé depuis un autre site
- **THEN** il est refusé et la session reste ouverte

#### Scenario: Le geste paraît dans le cadre de chaque écran
- **WHEN** un écran est servi dans le cadre de l'administration
- **THEN** la barre latérale et le tiroir portent chacun « Se déconnecter », après les rubriques, sans attendre l'exécution d'un script
- **AND** aucun terme de développeur n'y paraît (FR-117)

#### Scenario: Les écrans servis sans session n'offrent pas le geste
- **WHEN** l'écran de connexion ou l'écran de saisie du code de secours est affiché
- **THEN** il ne porte pas « Se déconnecter »

#### Scenario: Le geste se touche au doigt
- **WHEN** le tiroir est ouvert sur un écran de 360 px
- **THEN** « Se déconnecter » est visible sous les rubriques et mesure au moins 44 px de haut

#### Scenario: Le dossier d'instance dit comment se déconnecter
- **WHEN** l'éditrice lit « Ouvrir votre administration » dans le dossier d'instance
- **THEN** le texte nomme le geste « Se déconnecter »
