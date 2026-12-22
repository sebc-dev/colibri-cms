## Surface

Ce change touche l'outil de livraison, joué sur le poste de l'intégrateur, et les tests du produit.
Il n'ajoute aucune route, aucune liaison ni aucun secret au Worker, et rien de ce que voit
l'éditrice.

- **Un accès rouvert** : l'intégrateur redevient collaborateur du dépôt du client le temps d'un
  passage, après que tous ses accès ont été retirés à la livraison.
- **Une écriture de plus dans le dépôt du client** : un enregistrement qui remplace les fichiers du
  produit, et qui déclenche une mise en ligne dans le compte du client.
- **Deux lectures neuves d'un contenu non maîtrisé** : le fichier `VERSION` et le fichier
  d'instance, lus dans le dépôt du client, que d'autres que l'outil ont pu modifier.
- **Une interrogation de l'origine** du clone, par `git`.

## Menaces

1. **L'accès rouvert reste ouvert.** Un collaborateur oublié garde l'écriture sur un dépôt dont
   chaque changement est mis en ligne.
2. **Le passage introduit un identifiant de l'intégrateur ou un secret** dans le dépôt du client,
   par un fichier de la nouvelle version ou par l'enregistrement posé.
3. **Le passage écrase une publication de l'éditrice**, par un clone en retard ou un envoi imposé.
4. **Le nom de version lu dans le dépôt est hostile.** Passé à `git` comme référence, un texte
   commençant par `-` deviendrait une option ; recopié dans un message de refus, des séquences de
   contrôle réécriraient l'affichage.
5. **La clé d'accès de la personne qui livre fuit** vers les commandes que le geste lance, dont
   l'interrogation de l'origine, qui peut déclencher une aide d'authentification configurée sur le
   poste ou dans le clone.
6. **Une mise à niveau détruit des données personnelles ou les garde à tort.** Les demandes portent
   les données du visiteur ; une demande retirée ne doit en garder aucune (I17, ADR-0030).

## Mitigations

1. Le retrait est le dernier geste de la procédure et un cas de l'épreuve ; l'accès n'est donné que
   sur le dépôt, jamais sur le compte de la plateforme (design D8).
2. `controler --proscrire …` est rejoué avant l'envoi, sur les fichiers, l'historique et les
   anciennes versions (changes 021 et 022) ; l'enregistrement porte l'identité neutre, sans
   signature ; un scénario exige que le dépôt porté à une nouvelle version passe le contrôle.
   **Voie ajoutée par l'épreuve du ticket 08** : un dépôt livré avant l'identité neutre porte déjà, dans
   son historique, un identifiant de l'intégrateur, et le contrôle complet le refusera toujours. La
   procédure (`docs/livraison.md`, point P3) admet alors l'envoi si chaque refus du dépôt préparé figure
   déjà dans les refus d'un clone du dépôt d'avant le passage, ou en est la forme « ancienne version »,
   puis si `controler` passe avec les seuls identifiants qu'aucun refus de ce clone ne signale. Ce que
   cette voie prouve : aucun fichier ni enregistrement nouveau ne porte un identifiant. Ce qu'elle ne
   voit pas : une occurrence de plus d'un identifiant dans un fichier qui le portait déjà.
3. Clone à jour exigé avant d'écrire ; l'outil ne pousse pas ; la procédure n'indique jamais
   d'imposer un envoi (design D5). Un scénario l'éprouve sur de vrais dépôts.
4. Le nom lu dans `VERSION` est validé avant tout emploi (forme d'un nom d'étiquette, longueur
   bornée, pas de tiret en tête), résolu par `rev-parse --verify` après `--`, et neutralisé dans les
   messages comme le sont déjà les contenus de l'historique (change 021).
5. La règle du change 022 s'applique à toute commande nouvelle : la clé n'est confiée à aucune
   commande que l'outil lance. Le test qui relève l'environnement reçu par `git` couvre
   l'interrogation de l'origine.
6. La règle « ne fait qu'ajouter » interdit l'effacement ; I17 reste en vigueur ; le jeu figé porte
   une demande retirée, relue sans donnée du visiteur après mise à niveau.

## Données

Le jeu figé porte des données factices seulement : adresses en `.invalid`, noms inventés, code de
secours d'essai. Aucune donnée d'un client ni de l'instance témoin n'y entre. La sortie de l'épreuve
porte des captures du site et de l'administration du témoin ; elle est conservée hors de tout dépôt
versionné, et aucune capture ne montre un écran de clé.
