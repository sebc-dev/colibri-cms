# 05 — Le contrôle d'instance échoue quand il n'a pas pu lister les fichiers versionnés

**Bloqué par :** 02
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `tests/unit/controle-d-instance-depot.test.ts`, `tests/unit/controle-d-instance.test.ts`

## Ce que ça livre

Avant le premier envoi vers le dépôt du client, l'intégrateur lance le contrôle d'instance. Il lit
le fichier d'instance, les fichiers versionnés, l'historique du dépôt (quand des identifiants à
proscrire sont désignés) et les anciennes versions des fichiers (toujours). Après ce ticket, le
contrôle ne tient plus pour passé le point des fichiers versionnés quand il n'a pas pu les lister :
il échoue en nommant le point non contrôlé (FR-098, SC-013). C'est le point qui cherche les
identifiants de l'intégrateur et les valeurs à forme de clé dans le dépôt tel qu'il sera envoyé.

**État du code.** Le geste `controler` reçoit ses moyens de lecture en paramètre. Depuis le
ticket 02, il refuse quand le moyen `anciennesVersions` manque, et quand le moyen `historique`
manque alors que des identifiants sont désignés. Il ne lit encore les fichiers versionnés que si le
moyen `lister` est une fonction : sans lui, aucun fichier versionné n'est examiné, sans un mot, et
le contrôle peut rendre « prêt ». L'enveloppe réelle de l'outil fournit `lister` : le manque ne se
voit qu'avec une enveloppe incomplète, mais il rend alors « prêt » à tort.

**Ce que ce ticket livre :**

- Moyen de lister les fichiers versionnés manquant : un refus `fichiers versionnés : non contrôlés`,
  toujours, avec ou sans identifiant désigné.
- Le refus s'ajoute aux autres, il ne les remplace pas. Le geste rend le code 1 et ne dit pas
  « prêt ».
- Sans `lister`, aucun fichier courant n'est connu : toutes les anciennes versions lues sont jugées,
  sans rien écarter.
- Le contrôle ne modifie toujours ni les fichiers ni l'historique.

**Décisions à respecter.** Le manque est un refus dans la liste que la personne qui livre lit, pas
une exception : une exception couperait les autres refus et sortirait de ce format. Les messages
existants ne changent pas : ceux d'un fichier illisible, ceux d'une lecture qui échoue
(« illisible »), et les deux refus du ticket 02 (`anciennes versions : non contrôlées`,
`historique : non contrôlé`). L'appel du geste ne change pas. Le moyen « lire » manquant reste une
exception, comme aujourd'hui.

**Cas limites à couvrir.** `lister` absent seul ; `lister` absent avec `historique` et
`anciennesVersions` absents eux aussi, identifiants désignés (les trois refus s'ajoutent) ;
`lister` absent alors qu'une ancienne version porte un identifiant désigné (l'ancienne version est
jugée et son fichier nommé, le manque aussi) ; les trois moyens présents et rien d'autre refusé
(le contrôle rend « prêt »).

Chaque test neuf est prouvé par une panne volontaire du code, restauré ensuite.

**Dérogation déclarée.** Un test existant du geste, dans `tests/unit/controle-d-instance.test.ts`,
donne au contrôle un accès sans `lister` et attend « prêt » sur un dépôt prêt : il échouerait après
ce ticket. Il reçoit une doublure de `lister` qui rend une liste vide. C'est une retouche de test
existant limitée à cet ajout : aucune assertion n'est retirée ni affaiblie.

**Hors périmètre.** Les refus des deux autres moyens, livrés par le ticket 02. La logique de lecture
de l'historique et des anciennes versions (enregistrement tronqué, version manquante, lecture
coupée), traitée par le ticket 03. Le banc des vrais dépôts : l'enveloppe réelle fournit déjà
`lister`.

## Critères

- [ ] Joué sans le moyen de lister les fichiers versionnés du dépôt, le contrôle d'instance échoue en disant que les fichiers versionnés n'ont pas été contrôlés, et ne rend pas « prêt », même si aucun autre point n'est refusé   (SC-05a)
