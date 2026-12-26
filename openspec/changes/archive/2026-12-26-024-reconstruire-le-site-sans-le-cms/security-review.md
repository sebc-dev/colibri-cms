## Surface

- Un fichier de plus est déposé à la racine du dépôt de chaque client.
- Une commande de plus bâtit le site, sur le poste d'un tiers, depuis le contenu du dépôt.
- Le site reconstruit garde ses formulaires de devis, sans rien qui reçoive une demande.
- L'épreuve rouvre un accès en lecture au dépôt de l'instance témoin, ou en fait circuler une archive.

Aucune route serveur nouvelle, aucune entrée de visiteur nouvelle : le site reconstruit n'en a aucune.

## Menaces

1. **Le fichier de procédure nomme l'intégrateur ou un de ses comptes**, et le dépose chez chaque
   client (SC-012, SC-013).
2. **Un visiteur du site reconstruit saisit ses données dans un formulaire qui n'aboutit pas** :
   l'envoi part vers le site lui-même, où rien ne le reçoit.
3. **Le dossier produit emporte l'administration ou la réception des demandes**, servies par erreur.
4. **Le site reconstruit publie ce qui n'était pas publié** : un brouillon, une demande, une valeur
   d'instance.
5. **L'accès rouvert pour l'épreuve reste ouvert**, ou l'archive du dépôt témoin est laissée dans un
   dépôt versionné.
6. **La procédure fait installer ou lancer autre chose que ce que le dépôt fixe.**
7. **Le tiers écrit, d'après la description de l'envoi, une réception qui accepte tout** : envois
   en masse, valeurs hors de la déclaration, prix annoncé faux.

## Mitigations

1. Le fichier est le même pour tous les clients et ne porte aucun nom propre ; le contrôle
   d'instance le lit comme tout fichier versionné, et un scénario exige qu'un dépôt préparé passe
   le contrôle. Le banc le joue.
2. Choix arbitré par l'humain (design D1). L'envoi vise le même site, jamais un tiers ; il échoue,
   le visiteur lit le message d'échec du produit et garde sa saisie. L'hébergeur du site
   reconstruit peut journaliser cette requête : la procédure le dit au tiers, qui peut retirer la
   page ou brancher de quoi recevoir les demandes.
3. La commande ne copie que le dossier des pages publiques ; un scénario exige que le dossier
   produit ne porte ni page de l'administration ni programme qui reçoit une demande.
4. La reconstruction ne lit que `content/` et la branche des images du dépôt, qui ne portent que du
   publié (ADR-0019, ADR-0020) ; elle ne lit ni base ni brouillon, et n'affiche aucune valeur
   d'`instance.json`.
5. L'accès est en lecture seule, sur le dépôt seul, et son retrait est un cas de l'épreuve ; la
   sortie et toute archive sont gardées hors de tout dépôt versionné.
6. La procédure ne cite que `git`, Node à la version que le dépôt déclare, et `npm ci`, qui
   installe les versions du fichier de verrou.
7. La description ne révèle rien que le dépôt du client ne porte déjà : le script d'envoi y est
   lisible. La procédure dit que ce qui reçoit une demande doit vérifier ce qu'il reçoit et limiter
   les envois répétés ; le produit ne fournit pas cette réception et n'en répond pas (design D8).

## Données

Le site reconstruit ne porte que ce qui est déjà public : le contenu publié et les coordonnées du
site. Il ne garde aucune demande. Une demande tentée par un visiteur n'aboutit pas ; ses données
ne quittent son navigateur que vers l'hébergeur du site reconstruit, qui ne les traite pas. La sortie de
l'épreuve porte des pages publiques et des empreintes ; elle ne porte ni clé ni adresse privée.
