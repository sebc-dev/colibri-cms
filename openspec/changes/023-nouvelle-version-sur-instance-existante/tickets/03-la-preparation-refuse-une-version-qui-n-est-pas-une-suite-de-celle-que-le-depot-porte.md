# 03 — La préparation refuse une version qui n'est pas une suite de celle que le dépôt porte

**Bloqué par :** 02
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

Rien n'interdit aujourd'hui de rejouer la préparation avec une version plus ancienne que celle en
place. Le site serait alors servi par un code plus vieux que sa base, déjà mise à niveau, et
l'éditrice pourrait y perdre l'accès à ce qu'elle a écrit depuis (FR-106). L'outil ne peut pas
s'en garder : le dépôt d'un client ne dit pas quelle version il porte.

Après ce ticket, le dépôt du client dit sa version, et la préparation refuse une version qui n'en
est pas une suite.

**Ce que ce ticket livre :**

- La préparation inscrit, à la racine du dépôt du client, le nom de la version qu'elle pose : un
  fichier d'une ligne, lisible sans outil, qui ne porte que ce nom. Il est écrit à chaque passage,
  sur un dépôt vide comme sur un dépôt déjà préparé. Ce fichier n'existe pas dans le produit.
- Sur un dépôt déjà préparé, la préparation lit la version en place telle que le dépôt
  l'enregistre, et exige que la version désignée la contienne : la version en place doit être une
  ascendante de la version désignée dans le clone du produit. Sauter une version est admis.
- Une version antérieure à celle en place est refusée ; le refus nomme les deux versions.
- Une version en place que le clone du produit ne connaît pas est refusée ; le refus la nomme.
- Un dépôt préparé avant ce ticket ne porte aucun nom de version : la préparation aboutit, et dit
  que la version en place n'était pas connue.
- Tout refus intervient avant la première écriture : le dépôt n'est pas modifié.

**État du code.** La préparation vérifie que la version désignée existe dans le clone du produit,
puis compose l'arbre. Rejouée avec la même version, elle dit que le dépôt est déjà préparé et
n'enregistre rien ; ce comportement est gardé. Le banc porte un produit d'essai à deux étiquettes
(ticket 01) et sait rejouer sans fichier d'instance (ticket 02).

**Décisions à respecter.**
- L'ordre des versions est l'ascendance, pas une comparaison de numéros : les étiquettes n'ont pas
  de format imposé.
- Le nom lu dans le dépôt est un contenu non maîtrisé. Avant tout emploi, il est validé (forme
  d'un nom d'étiquette, longueur bornée, pas de tiret en tête) ; il est passé aux commandes après
  un séparateur d'options ; il est neutralisé dans les messages, comme le sont déjà les contenus
  de l'historique.
- Le nom de version n'est pas une valeur d'instance : il n'entre pas dans le fichier d'instance
  (I8, I19, ADR-0034).
- La clé d'accès de la personne qui livre n'est confiée à aucune commande nouvelle (change 022).
- Le contrôle d'instance doit continuer d'accepter un dépôt qui porte ce fichier.

**Hors périmètre.** Revenir à une version antérieure : ni outillé, ni éprouvé. Montrer la version
dans l'administration. Le clone en retard (04).

**Références.** `design.md` (D3, D4) et `security-review.md` (menace 4) du change, ADR-0037.

## Critères

- [x] Quand la préparation aboutit, sur un dépôt vide ou déjà préparé, le dépôt porte le nom de la version posée   (SC-03a)
- [x] Quand la préparation est rejouée avec une version plus récente, le dépôt porte le nom de la nouvelle version, et plus celui de l'ancienne   (SC-03b)
- [x] Quand la préparation est rejouée en désignant une version antérieure à celle que le dépôt porte, la préparation s'arrête en nommant les deux versions, et le dépôt n'est pas modifié   (SC-03c)
- [x] Quand le dépôt porte le nom d'une version que le clone du produit ne connaît pas, la préparation s'arrête en nommant cette version, et le dépôt n'est pas modifié   (SC-03d)
- [x] Quand la préparation est rejouée avec une version sur un dépôt préparé qui ne porte aucun nom de version, la préparation aboutit, et elle dit que la version en place n'était pas connue   (SC-03e)
