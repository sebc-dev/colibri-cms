## Why

Les relectures du change 021 (PR #394 à #400) ont relevé, sur l'outil de livraison, des manques que
chaque ticket a écartés comme hors de son périmètre ; ils ont été confirmés dans le code de `main`
(`6a89173`) le 2026-12-09. Deux touchent une promesse du produit : la clé d'accès de la personne qui
livre est encore confiée aux commandes lancées dans le dépôt du client, et le contrôle d'instance
tient pour passé un point qu'il n'a pas pu jouer. Les autres sont des trous de preuve : ce qui lit le
poste pour de vrai n'est exercé par aucun test, et trois vérifications du dépôt préparé laissent
passer plus que leur titre ne dit. Ce change les ferme avant la première livraison à un vrai client.
Il sert l'Epic D, story « Déployer une instance au nom du client » (livrée par le change 020,
corrigée par le 021), et les exigences FR-098 et SC-013 : aucun identifiant ni aucune clé de
l'intégrateur chez le client.

## What Changes

- **La clé d'accès de la personne qui livre n'est confiée à aucune commande.** Aujourd'hui, seules
  les lectures de l'inventaire par la commande de la plateforme et par celle de la forge partent sans
  elle. Les commandes lancées dans le dépôt du client pendant la préparation, la question posée
  avant d'écrire l'inventaire et la lecture des anciennes versions par le contrôle la reçoivent
  encore ; une automatisation locale du dépôt du client pourrait la lire. La revue de sécurité du
  change 021 (parade M2) le demandait déjà pour toute commande. La clé ne sert plus qu'aux deux
  lectures de la plateforme qui l'emploient, faites sans lancer de commande.
- **Le contrôle d'instance échoue quand un de ses points n'a pas pu être joué.** Aujourd'hui,
  l'historique du dépôt et les anciennes versions des fichiers ne sont lus que si le moyen de les
  lire est fourni ; sans lui, le point est sauté sans un mot et le contrôle peut rendre « prêt ». Il
  en va de même des fichiers versionnés quand le moyen de les lister manque. Il refuse désormais,
  en nommant le point non contrôlé.
- **Ce qui lit le poste pour de vrai est prouvé.** Le retrait de la clé de l'environnement d'une
  commande, le découpage de l'historique en enregistrements et la lecture du flux des anciennes
  versions (version manquante, flux coupé, contenu binaire) reçoivent leurs tests, sur leur logique
  et sur de vrais dépôts. Sur de vrais dépôts, un faux `git` relève ce que reçoit chaque commande
  git du contrôle : la preuve par les doubles ne peut pas voir une commande lancée à côté du point
  de retrait de la clé.
- **Un historique lu de façon incomplète est un refus.** Aujourd'hui, un enregistrement auquel il
  manque des champs est ignoré sans un mot ; le contrôle échoue désormais en disant que
  l'historique n'a pas pu être contrôlé.
- **Trois vérifications du dépôt préparé sont resserrées** : la préparation doit aboutir pour chacun
  des deux dépôts d'essai et non pour un seul ; un dépôt préparé avec un fichier d'instance prêt
  doit passer le contrôle en entier, ce qu'aucun dépôt d'essai ne permet de constater aujourd'hui
  (le contrôle y rend toujours un refus, pour le domaine réservé et le compte d'exemple) ; une
  ancienne version portée par la seule branche des images doit être dite « ancienne version ».
- `docs/livraison.md` dit que la clé n'est confiée à aucune commande.

Aucun changement cassant : les appels des gestes ne changent pas.

Hors périmètre : le rôle de membre de la procédure (« D1 Admin » et « Administrator Read Only »),
qui ne se constate que lors d'une livraison et figure au cahier de recette (§ 52) ; toute nouvelle
fonction de l'outil ; les autres secrets du poste (accès à la forge), que leurs commandes emploient
légitimement.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `livraison-d-instance` : la clé d'accès de la personne qui livre n'est confiée à aucune commande
  lancée par l'outil, quel que soit le geste ; elle ne sert qu'aux lectures de la plateforme qui
  l'emploient. Un dépôt préparé avec un fichier d'instance prêt passe le contrôle d'instance, et la
  préparation aboutit pour chaque fichier d'instance.
- `configuration-d-instance` : le contrôle d'instance échoue, en le disant, quand les fichiers
  versionnés du dépôt, son historique ou les anciennes versions de ses fichiers n'ont pas pu être
  contrôlés faute de moyen de les lister ou de les lire, ou quand la lecture de l'historique ou des
  anciennes versions est incomplète (enregistrement tronqué, version manquante, lecture
  coupée). Le refus d'une ancienne version de la branche des images dit « ancienne version ».

## Impact

- **Code** : `scripts/livraison.mjs` (lancement des commandes, gestes `controler`, `depot`,
  `inventaire`, lecture de l'historique et des anciennes versions), `src/platform/instance/controle.ts`
  (logique de lecture extraite de l'outil).
- **Tests** : `tests/unit/controle-d-instance-depot.test.ts`, `tests/unit/inventaire-de-livraison.test.ts`,
  `tests/unit/plateforme-de-livraison.test.ts`, `tests/unit/depot-du-client.test.ts`,
  `tests/static/depot-du-client-statique.test.ts`, et le banc `scripts/batir-site-jetable.mjs`. Des
  tests existants du contrôle fournissent désormais les trois moyens (lister, historique, anciennes
  versions) : leurs doublures sont complétées, aucune assertion n'est retirée.
- **Documents** : `docs/livraison.md`.
- **Ligne de commande de l'intégrateur** : inchangée. Une personne qui comptait sur sa clé d'accès
  pour faire agir la commande de la plateforme dans `base` ou `semer` doit passer par la connexion,
  comme la procédure l'écrit déjà.
- **Instance en service, éditrice** : aucun effet.
- **Dépendances** : aucune nouvelle.
