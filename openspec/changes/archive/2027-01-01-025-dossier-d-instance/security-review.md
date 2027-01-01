## Surface

- **Un document qui recense les comptes du client.** La fiche remplie porte l'adresse du site, les
  comptes, leurs titulaires et ceux dont la récupération passe par la boîte de l'éditrice. Elle ne
  porte ni valeur ni lieu de rangement (arbitrage du 2026-12-28). Elle ne vit dans aucun dépôt ;
  elle est remise au client.
- **Une procédure qui change l'adresse autorisée par des commandes sur la base.** Elle se joue dans
  la console du compte de la plateforme du client. Qui tient ce compte tient déjà la base.
- **Une route de plus dans l'administration**, en lecture seule, derrière la session. Aucune entrée
  externe, aucune écriture, aucun script neuf.
- **Une épreuve** qui ouvre une session des comptes du serveur de recette, y ajoute une adresse de
  destination, y remplace la clé du dépôt et y change l'adresse autorisée.

Aucune permission neuve, aucun secret neuf, aucune route publique.

## Menaces

1. **La fiche dit quelle boîte ouvre quels comptes.** Qui la lit sait quels comptes font vivre le
   site et lesquels tombent avec la boîte de l'éditrice.
2. **Une valeur finit dans le dossier.** Une clé ou le code de secours recopié « pour dépanner »
   défait ADR-0032 et SC-013.
3. **Le réétablissement sert à prendre l'administration.** Un tiers malveillant, ou un prestataire
   remercié, inscrit sa propre adresse.
4. **Une faute de frappe dans le bloc de commandes** vide une autre table ou laisse l'instance sans
   adresse autorisée.
5. **L'écran « Aide » fuit une donnée de l'instance** ou guide un intrus qui a volé une session.
6. **Le dossier rempli reste chez l'intégrateur**, dont la disparition ou la compromission
   l'expose.
7. **L'épreuve laisse une trace** : adresse de destination de test, session du client ouverte,
   sortie qui porte une adresse.
8. **La mise en forme ajoute les coordonnées de l'intégrateur comme recours**, et le dossier cesse
   de valoir sans lui.

## Mitigations

1. La fiche ne dit plus où chercher une clé, un mot de passe ou le code de secours : elle ne le
   demande pas. La livraison la remet au client, qui la garde dans un espace à lui ; elle n'entre
   ni dans un dépôt ni dans un partage public, et l'intégrateur n'en garde aucune copie.
2. La fiche n'a aucune place pour une valeur ni pour un lieu de rangement. Un contrôle refuse, dans
   le modèle, toute valeur de la forme d'une clé et toute demande de lieu de rangement. La fiche
   remplie n'entre
   dans aucun dépôt, donc aucun contrôle ne la lit : l'épreuve vérifie à la main celle remplie pour
   le serveur de recette.
3. Le réétablissement n'ouvre aucune porte neuve : il exige le compte de la plateforme du client,
   qui permet déjà de lire et d'écrire la base. La procédure le dit, et rappelle que retirer un
   prestataire de ce compte est le seul moyen de lui fermer ce geste. Le bloc ferme toutes les
   sessions : une prise de contrôle se voit, l'éditrice est déconnectée. L'ancien code de secours
   n'est jamais retrouvé ; le nouveau est créé par l'éditrice, sur son écran.
4. Le bloc est écrit une fois, copié tel quel, et gardé par un test qui le joue sur une vraie base
   de test. Il se termine par l'inscription de l'adresse : s'il est interrompu, le rejouer en
   entier rétablit l'état voulu. La procédure dit de vérifier ensuite que la table des adresses
   porte une seule ligne.
5. L'écran ne lit ni la base ni `instance.json` : il ne peut rien fuir de l'instance, et un test le
   vérifie sur l'adresse autorisée. Il ne porte aucune des procédures du tiers. Ce qu'il dit du code
   de secours et du remplacement d'adresse est déjà lisible sur les écrans concernés.
6. La livraison fait retirer le dossier rempli de tout espace de l'intégrateur après remise.
7. L'épreuve reprend les règles du § 54 du cahier : session ouverte et fermée par l'humain, adresse
   de destination de test retirée à la fin, adresse autorisée d'origine rétablie et vérifiée, sortie
   relue pour toute clé ou adresse privée avant d'être rangée. L'ancienne clé du dépôt de la
   recette, encore valable après son remplacement, est supprimée par l'humain.
8. Le modèle interdit tout renvoi vers l'intégrateur dans un geste, et un contrôle le garde sur le
   texte brut. La mise en forme est hors du produit : la règle est écrite en tête du modèle, à
   l'adresse de celui qui met en forme.

## Données

- **Données personnelles.** La fiche remplie porte le nom du client, ses adresses e-mail et les
  noms de ses comptes. Elle appartient au client et ne quitte pas ses espaces après la livraison.
  Le modèle versionné n'en porte aucune.
- **Secrets.** Aucun n'est lu, écrit ni déplacé par ce change. Le réétablissement retire une
  empreinte et des sessions ; il ne révèle rien.
- **Sortie de l'épreuve.** Gardée hors des dépôts, sans clé ni adresse privée, comme celle de
  l'épreuve de réversibilité.
