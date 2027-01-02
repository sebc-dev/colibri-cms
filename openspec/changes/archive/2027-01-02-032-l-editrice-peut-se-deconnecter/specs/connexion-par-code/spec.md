## ADDED Requirements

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

## MODIFIED Requirements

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
