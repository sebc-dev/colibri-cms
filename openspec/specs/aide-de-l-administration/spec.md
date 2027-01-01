# aide-de-l-administration Specification

## Purpose
Donner à l'éditrice, dans son administration, la documentation commune dont elle a besoin : comment
publier, comment retrouver son administration, et à qui remettre le dossier d'instance le jour où
quelqu'un d'autre s'occupe de son site.

## Requirements

### Requirement: L'administration offre un écran « Aide »

L'administration SHALL offrir un écran « Aide », atteint depuis l'écran Réglages. Comme tout écran
de l'administration, il MUST exiger une session ouverte. Il MUST s'afficher sans attendre
l'exécution d'un script.

#### Scenario: L'écran Réglages mène à l'aide
- **WHEN** l'éditrice ouvre l'écran Réglages
- **THEN** elle y trouve un lien « Aide » qui ouvre l'écran « Aide »

#### Scenario: Sans session, l'aide ne s'ouvre pas
- **WHEN** un visiteur sans session demande l'écran « Aide »
- **THEN** il est renvoyé vers la connexion

#### Scenario: L'aide est lisible sans script
- **WHEN** l'écran « Aide » est demandé avec une session ouverte
- **THEN** la réponse du serveur porte déjà tout le texte de l'aide

### Requirement: L'aide dit comment publier et comment retrouver son administration

L'écran « Aide » SHALL porter : la procédure de publication, telle que le dossier d'instance la
donne ; ce que l'éditrice fait quand elle ne reçoit plus ses codes (le code de secours, puis le
remplacement de son adresse) ; ce qu'elle fait quand une publication n'aboutit pas ; et ce qu'est le
dossier d'instance, à remettre à la personne qui s'occupe de son site. La procédure de publication
MUST être le même texte que celui du dossier.

#### Scenario: L'aide porte la procédure de publication du dossier
- **WHEN** on compare la procédure de publication de l'écran « Aide » à celle du modèle de dossier
- **THEN** les deux textes sont identiques

#### Scenario: L'aide dit quoi faire sans code reçu
- **WHEN** l'éditrice lit l'écran « Aide »
- **THEN** elle y lit qu'elle peut entrer par son code de secours, puis remplacer son adresse depuis l'écran « Adresse e-mail »

#### Scenario: L'aide dit quoi faire d'une publication qui n'aboutit pas
- **WHEN** l'éditrice lit l'écran « Aide »
- **THEN** elle y lit que ses corrections restent en place et qu'elle prévient la personne qui s'occupe de son site

#### Scenario: L'aide présente le dossier d'instance
- **WHEN** l'éditrice lit l'écran « Aide »
- **THEN** elle y lit qu'un dossier lui a été remis avec son site, et qu'elle le remet à la personne qui s'occupe de son site

### Requirement: L'aide est la même partout et ne porte aucune donnée de l'instance

Le contenu de l'écran « Aide » SHALL être le même pour toutes les instances d'une même version. Il
MUST NOT porter de donnée de l'instance : ni adresse, ni nom de compte, ni lieu de rangement, ni
valeur d'identifiant. Il MUST NOT nommer l'intégrateur. Il MUST NOT employer de terme de
développeur. Il MUST NOT porter les procédures de redéploiement, de reconstruction ni de
réétablissement, qui s'adressent à un tiers et vivent dans le dossier.

#### Scenario: L'aide est identique sur deux instances
- **WHEN** l'écran « Aide » est demandé sur deux instances de la même version, à l'adresse autorisée différente
- **THEN** les deux réponses portent le même texte d'aide

#### Scenario: L'aide ne montre pas l'adresse autorisée
- **WHEN** l'écran « Aide » est demandé avec une session ouverte
- **THEN** la réponse ne porte pas l'adresse autorisée de l'instance

#### Scenario: L'aide n'emploie aucun terme de développeur
- **WHEN** le contrôle du produit lit le texte de l'écran « Aide »
- **THEN** il n'y trouve aucun terme de développeur

#### Scenario: L'aide ne porte pas les procédures du tiers
- **WHEN** le contrôle du produit lit le texte de l'écran « Aide »
- **THEN** il n'y trouve aucune commande, ni les procédures de redéploiement, de reconstruction ou de réétablissement

### Requirement: L'écran « Aide » se lit sur un téléphone

L'écran « Aide » SHALL se lire sur une seule colonne à 360 px de large, sans défilement horizontal.
Ses liens MUST mesurer au moins 44 px de haut.

#### Scenario: L'aide tient à 360 px
- **WHEN** l'écran « Aide » est ouvert à 360 px de large
- **THEN** le texte tient sur une colonne, sans défilement horizontal, et chaque lien mesure au moins 44 px de haut
