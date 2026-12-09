# 02 — Le contrôle d'instance échoue quand un de ses points n'a pas pu être joué

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `tests/unit/controle-d-instance-depot.test.ts`, `tests/unit/controle-d-instance.test.ts`

## Ce que ça livre

Avant le premier envoi vers le dépôt du client, l'intégrateur lance le contrôle d'instance. Il lit
le fichier d'instance, les fichiers versionnés, l'historique du dépôt (quand des identifiants à
proscrire sont désignés) et les anciennes versions des fichiers (toujours). Après ce ticket, le
contrôle ne tient plus pour passé un point qu'il n'a pas joué : sans le moyen de lire les anciennes
versions, ou sans celui de lire l'historique alors que des identifiants sont désignés, il échoue en
nommant le point non contrôlé (FR-098, SC-013).

**État du code.** Le geste `controler` reçoit ses moyens de lecture en paramètre. Il ne lit
l'historique que si le moyen `historique` est une fonction, et les anciennes versions que si le
moyen `anciennesVersions` en est une. Sans eux, le point est sauté sans un mot et le contrôle peut
rendre « prêt ». L'enveloppe réelle de l'outil fournit les deux : le manque ne se voit qu'avec une
enveloppe incomplète, mais il rend alors « prêt » à tort.

**Ce que ce ticket livre :**

- Moyen de lire les anciennes versions manquant : un refus `anciennes versions : non contrôlées`,
  toujours.
- Moyen de lire l'historique manquant : un refus `historique : non contrôlé`, seulement si des
  identifiants sont désignés. Une liste faite de chaînes blanches reste tenue pour vide, comme
  aujourd'hui.
- Le refus s'ajoute aux autres, il ne les remplace pas. Le geste rend le code 1 et ne dit pas
  « prêt ».
- Le contrôle ne modifie toujours ni les fichiers ni l'historique.

**Décisions à respecter.** Le manque est un refus dans la liste que la personne qui livre lit, pas
une exception : une exception couperait les autres refus et sortirait de ce format. Les messages
existants ne changent pas, ceux d'une lecture qui échoue (« illisible ») compris. L'appel du geste
ne change pas.

**Cas limites à couvrir.** Les quatre combinaisons des deux moyens, présents ou absents, croisées
avec la liste d'identifiants vide ou non ; la liste faite de chaînes blanches.

Chaque test neuf est prouvé par une panne volontaire du code, restauré ensuite.

**Dérogation déclarée.** Les tests existants du contrôle donnent au geste un accès sans ces deux
moyens : le harnais du dépôt en mémoire, et les tests du geste qui ne passent que « lire ». Ils
échoueraient tous après ce ticket. Ils reçoivent deux doublures qui rendent une liste vide. C'est
une retouche de tests existants limitée à cet ajout : aucune assertion n'est retirée ni affaiblie.

**Hors périmètre.** La clé d'accès de la personne qui livre et l'environnement des commandes. La
logique de lecture de l'historique et des anciennes versions (enregistrement tronqué, version
manquante, lecture coupée), traitée par un autre ticket. Le banc des vrais dépôts : l'enveloppe
réelle fournit déjà les deux moyens.

## Critères

- [ ] Joué sans le moyen de lire les anciennes versions des fichiers, le contrôle d'instance échoue en disant que les anciennes versions n'ont pas été contrôlées, et ne rend pas « prêt », même si aucun autre point n'est refusé   (SC-02a)
- [ ] Joué avec une liste d'identifiants à proscrire, sans le moyen de lire l'historique du dépôt, le contrôle échoue en disant que l'historique n'a pas été contrôlé   (SC-02b)
- [ ] Joué sans liste d'identifiants à proscrire et sans le moyen de lire l'historique, les anciennes versions étant lisibles et sans clé, le contrôle ne refuse rien au titre de l'historique   (SC-02c)
- [ ] Joué sans le moyen de lire les anciennes versions, sur un dépôt dont un fichier versionné porte un identifiant à proscrire, le contrôle échoue en nommant ce fichier et en disant que les anciennes versions n'ont pas été contrôlées   (SC-02d)
