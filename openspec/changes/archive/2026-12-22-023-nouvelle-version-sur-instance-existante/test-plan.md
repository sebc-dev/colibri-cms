## Niveaux

- **Unité** : la décision du passage (version en place, version désignée, clone à jour, fichier
  d'instance désigné ou non) et le contrôle des mises à niveau (lecture d'un texte SQL). Logique
  pure, beaucoup de cas, aucun processus.
- **Intégration sur de vrais dépôts** : le geste `depot` rejoué, sur des dépôts git créés par le
  test, avec une origine locale. C'est le niveau déjà employé par `tests/unit/depot-du-client.test.ts`
  et `controle-d-instance-depot.test.ts` ; un produit d'essai à deux étiquettes y est monté.
- **Intégration dans `workerd`** : le jeu figé, sur la base D1 servie par Miniflare, lu par les
  magasins du produit (ADR-0014).
- **Épreuve réelle** : le passage de l'instance témoin, hors de toute suite automatisée.

## Oracle

- Geste : l'arbre du dépôt après le passage. Fichiers du produit comparés à `git archive` de
  l'étiquette ; contenu, fichier d'instance et branche des images comparés à leur état d'avant, par
  empreinte. Refus : code de sortie, message qui nomme, et `git status` plus `git rev-parse HEAD`
  inchangés.
- Contrôle des mises à niveau : pour un texte SQL donné, la liste des refus (fichier, instruction).
- Jeu figé : les valeurs relues par les magasins du produit, comparées à des valeurs attendues
  écrites dans le test — jamais relues depuis le jeu lui-même.
- Procédure : la présence, dans le chapitre, des attributions de session et du dernier geste.

## Cas limites

- Version : la même, une suite directe, une suite qui saute une version, une antérieure, une
  étiquette inconnue du produit, deux étiquettes sans ascendance commune.
- `VERSION` du dépôt : absent, vide, suivi d'un saut de ligne, nom inconnu.
- Clone : à jour, en retard d'une publication, en avance (un enregistrement local non envoyé),
  sans origine, origine injoignable.
- Fichier d'instance : désigné, non désigné sur dépôt préparé, non désigné sur dépôt vide, celui du
  dépôt devenu inadmissible.
- Fichiers du produit : ajouté par la version, retiré par la version, renommé, déplacé sous un
  dossier exclu du dépôt du client.
- SQL : casse mêlée, instruction sur plusieurs lignes, mot-clé dans un commentaire ou dans une
  chaîne (ne doit pas faire refuser), `alter table … add column` avec `not null` et `default`, avec
  `not null` seul, sans `not null` ; fichier au numéro égal au seuil, juste au-dessus.
- Jeu figé : demande retirée (I17 : la contrainte reste vérifiée), brouillon d'un champ à choix
  portant toute sa liste (ADR-0026), code de secours haché, base rejouée deux fois.

## Doubles

- Aucun double de `git` pour le geste : de vrais dépôts. Le faux `git` du change 022 ne sert que
  là où l'on relève ce que reçoit une commande.
- Une origine injoignable est une adresse de dépôt locale inexistante, pas un double.
- Aucun double de la base : D1 réelle de Miniflare.

## Zones sans test automatisé

- **La mise en ligne dans le compte du client**, le site servi pendant le passage, le constat de la
  construction : mode `observé`, sur l'instance témoin, gestes du client faits par l'utilisateur.
- **Ce que l'éditrice retrouve après le passage** (brouillons, demandes, publication) : recette
  jouée au navigateur sur l'instance témoin, cas ajoutés à `docs/cahier-de-test.md`.
- **Le chapitre de la procédure** : relu par un humain ; un test peut en vérifier les mentions
  obligatoires, pas la justesse.
