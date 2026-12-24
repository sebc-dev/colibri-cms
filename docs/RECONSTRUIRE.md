# Reconstruire le site sans le CMS

Ce texte s'adresse à un technicien qui doit rebâtir le site public à partir du seul dépôt du client.
Il ne demande ni compte, ni clé, ni passage par l'administration. Il ne demande que le dépôt du client
et trois outils : git, Node et npm.

## Outils nécessaires

- git ;
- Node, en version `>=22.12.0` (c'est la version que déclare le fichier `package.json`) ;
- npm, livré avec Node. Il lit le registre public des paquets et installe les versions fixées par le verrou du dépôt. Il récupère aussi, pour le geste 4, le paquet `serve` en version fixée : ce n'est pas un outil de plus à installer.

## Les gestes

1. Cloner le dépôt en entier. Le clone doit reprendre toutes les branches, y compris celle des images :
   sans elle, les images manquent et la reconstruction refuse de continuer.

   ```
   git clone ADRESSE-DU-DEPOT site
   cd site
   ```

2. Installer les outils du projet, exactement aux versions du verrou.

   ```
   npm ci
   ```

3. Produire le site public.

   ```
   npm run reconstruire
   ```

   La commande récupère les images publiées, construit le site et ne garde que les pages publiques,
   dans le dossier `site-reconstruit/`. Si la construction refuse (par exemple une image sans contenu),
   la commande s'arrête avec la cause et ne laisse aucun dossier `site-reconstruit/`.

4. Vérifier le résultat en local : servir le dossier `site-reconstruit/` avec un petit serveur de fichiers
   récupéré par npm, puis ouvrir dans un navigateur l'adresse locale qu'il affiche (en général `http://localhost:3000`).

   ```
   npm exec --yes -- serve@14.2.4 site-reconstruit
   ```

   Contrôler que les pages, les images et les coordonnées s'affichent. Arrêter le serveur avec Ctrl+C.

## Ce que le site reconstruit ne fait pas

- Il n'offre aucune administration : personne ne peut y modifier le contenu.
- Un formulaire de devis s'y affiche, mais il n'envoie aucune demande tant qu'aucun serveur ne reçoit ses envois.
- Les coordonnées du site (adresse, téléphone, courriel) restent affichées sur chaque page.
- Une tentative d'envoi d'un visiteur peut apparaître dans le journal de l'hébergeur, qui la reçoit même sans suite.

## L'envoi d'une demande

Quand un visiteur valide le formulaire de devis, la page envoie une requête POST en JSON à l'adresse
`/api/public/demandes`, sur le même site que la page.

Le corps de la requête porte quatre renseignements :

- `formulaire` : l'identifiant du formulaire rempli ;
- `page` : l'identifiant de la page où il se trouve ;
- `valeurs` : les réponses du visiteur, champ par champ ;
- `totalAffiche` : le total estimé affiché au visiteur au moment de l'envoi.

La réponse du serveur décide de ce que le visiteur lit :

- réponse de succès : demande envoyée, le visiteur lit la confirmation ;
- 400 : champ refusé, le visiteur voit signalés les champs en cause. Pour les désigner, le corps de la réponse est en JSON : il porte `statut` égal à `champs`, et `champs`, une liste dont chaque élément porte `champ` (l'identifiant du champ refusé) et `motif` (`vide`, `forme` ou `longueur`). Tout autre corps de 400 donne un envoi échoué ;
- 409 : formulaire changé, le visiteur lit que le formulaire a été modifié depuis l'affichage de la page ;
- 429 : limite d'envois atteinte, le visiteur lit qu'il doit réessayer plus tard ;
- toute autre réponse, ou une requête qui n'aboutit pas : envoi échoué, le visiteur lit que l'envoi n'a pas abouti.

## Recevoir les demandes

Recevoir les demandes reste à écrire par le tiers : ce dépôt ne fournit aucun programme qui les reçoive.
Ce que le tiers écrit doit vérifier ce qu'il reçoit (le formulaire, la page, les valeurs et le total attendus)
et limiter les envois répétés, pour qu'un même visiteur ne puisse pas inonder le serveur.
