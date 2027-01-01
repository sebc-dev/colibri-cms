## Niveaux

- **Statique (lecture de fichiers).** Le modèle de dossier est du texte : la plupart de ses
  exigences se jugent en lisant `docs/dossier-d-instance/` depuis un test, comme
  `tests/unit/procedure-de-reconstruction.test.ts` lit `RECONSTRUIRE.md`. Parties présentes, lignes
  de la fiche, absence d'identifiant de l'intégrateur, absence de valeur de clé, mots de la
  procédure de publication.
- **Intégration (workerd, vraie base D1 locale).** Deux sujets : le bloc de commandes du
  réétablissement, joué sur la base puis jugé par les vraies routes de connexion ; l'écran « Aide »,
  demandé par `SELF.fetch` avec et sans session.
- **Recette au navigateur.** L'écran « Aide » à 360 px, et le lien depuis Réglages.
- **Épreuve sur le serveur de recette.** La passation (SC-014), hors de toute suite de tests.

Aucun test de bout en bout neuf dans la suite : l'épreuve en tient lieu, une fois.

## Oracle

| Scénario | Oracle |
|---|---|
| Le modèle porte ses six parties | les six fichiers existent, chacun avec son titre |
| Le modèle ne nomme pas l'intégrateur | le jugement de `controler --proscrire`, appliqué aux fichiers du modèle avec une liste d'identifiants composée dans le test, ne signale rien |
| Aucune valeur d'identifiant | le jugement « forme d'une clé d'accès » du contrôle d'instance ne signale rien |
| La fiche ne demande aucun lieu de rangement | aucun nom de la liste des clés que le produit sait lire, ni « mot de passe », ni « rang », ne figure dans une ligne à remplir de la fiche |
| Aucune partie du modèle ne demande un lieu de rangement | aucune procédure ne renvoie à un lieu « que la fiche désigne » |
| La fiche demande les deux adresses en entier | deux lignes à remplir, « Adresse du site » et « Adresse de l'administration » ; aucune phrase ne fait composer une adresse |
| La fiche n'a pas d'introduction adressée à la personne qui la remplit | rien entre le titre de la fiche et sa première section |
| La fiche dit pourquoi elle demande ce qui dépend de la boîte | la section explique la perte du compte avant ses trois lignes à remplir : plateforme, dépôt, nom de domaine |
| Publication : aucun terme de développeur | aucun mot d'une liste écrite dans le test |
| Aide et dossier : même procédure de publication | texte visible de l'écran, normalisé, égal au texte de `publication.md`, normalisé |
| Réétablissement : la nouvelle adresse ouvre | après le bloc, la route de demande de code inscrit un code pour la nouvelle adresse |
| Réétablissement : l'ancienne n'ouvre plus | après le bloc, aucun code n'est inscrit pour l'ancienne ; une session d'avant reçoit le renvoi vers la connexion |
| Réétablissement : ancien code de secours refusé | après le bloc, la route de reprise refuse l'ancien code ; l'écran « Code de secours » propose la création |
| Réétablissement : remplacement en cours abandonné | après le bloc, plus aucune ligne de remplacement ni de code de remplacement |
| Aide : sans session | renvoi vers la connexion |
| Aide : aucune donnée d'instance | la réponse ne contient pas l'adresse autorisée semée par le test |

Les scénarios « chaque geste se joue avec les accès du client », « la procédure dit… » et ceux de
la remise du dossier n'ont pas d'oracle automatique complet : un test vérifie la présence des
mentions exigées, l'épreuve vérifie qu'elles suffisent.

## Cas limites

- Réétablissement sur une base **sans** code de secours, **sans** session, **sans** remplacement en
  cours : le bloc aboutit quand même.
- Réétablissement vers **la même** adresse que celle en place : l'adresse reste autorisée, sessions
  et code de secours sont retirés.
- Adresse nouvelle avec une majuscule : le test fixe ce que la connexion accepte, et la procédure
  s'aligne.
- Une table d'authentification ajoutée par une migration future et absente du bloc : le test
  échoue.
- Fiche : le code de secours n'y est plus nommé ; la règle « ni valeur ni lieu de rangement » se
  lit dans la présentation du dossier.
- Aide : session expirée ; écran étroit (360 px) ; lecture sans script.

## Doubles

Aucun double neuf. Le bloc de commandes est joué sur la base D1 locale de Miniflare (ADR-0014).
L'envoi d'un code est jugé par ce que la base inscrit, pas par un message : la suite a déjà ce
patron. Les identifiants de l'intégrateur et les valeurs de clé factices sont composés dans le test,
comme le fait le banc.

## Zones sans test automatisé

- **L'épreuve de passation** (six scénarios) : mode `observé`, jouée sur le serveur de recette en
  session avec l'humain, consignée au cahier de recette, sortie gardée hors des dépôts. La session
  des comptes de la recette, l'ajout et la vérification d'une adresse de destination et la création
  du code de secours sont des gestes humains.
- **La remise du dossier à la livraison** : un test lit que `docs/livraison.md` porte le geste ;
  où le client garde ensuite le dossier relève de lui seul, et ne se vérifie pas.
- **L'écran « Aide » à 360 px** : recette au navigateur piloté, cas ajoutés au cahier.
- **La suffisance des procédures** : seule l'épreuve dit si un tiers s'en sort sans question.
