# 03 — Une lecture incomplète de l'historique ou des anciennes versions est un refus

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `src/platform/instance/controle.ts`, `scripts/livraison.mjs`, `scripts/batir-site-jetable.mjs`, `tests/unit/controle-d-instance-lecture.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

Le contrôle d'instance lit l'historique du dépôt du client et les anciennes versions de ses
fichiers, sur toutes les branches, pour y chercher un identifiant de l'intégrateur ou une clé
d'accès. Après ce ticket, il ne juge que ce qu'il a lu en entier : un enregistrement auquel il
manque des champs, une ancienne version qui manque, ou une lecture coupée avant la fin font échouer
le contrôle, qui le dit. Une ancienne version binaire ne décale pas la lecture des suivantes. La
logique de ces lectures devient testable sans lancer de commande (FR-098, SC-013).

**État du code.** Deux lectures vivent dans l'outil de livraison, prises dans des fonctions qui
lancent des commandes, donc hors de portée des tests (ils tournent dans `workerd`, qui ne lance
aucune commande, ADR-0014) :

- L'historique : la sortie de `git log -z`, six champs par enregistrement (identifiant, nom et
  adresse de l'auteur, nom et adresse de la personne qui l'a posé, message), est découpée par une
  boucle qui ignore sans rien dire un dernier paquet de moins de six champs.
- Les anciennes versions : le flux de `git cat-file --batch` est analysé au fil des morceaux
  reçus, avec `Buffer`. Un objet `missing`, un en-tête à moins de trois champs ou une fin de flux
  avant le dernier objet attendu lèvent déjà, et le contrôle en fait un refus « illisibles ». Aucun
  test n'exerce cet analyseur hors d'un vrai dépôt.

**Ce que ce ticket livre :**

- Deux fonctions pures rejoignent le module du jugement du contrôle, à côté de ce qu'elles
  alimentent. Le découpage de l'historique en enregistrements. L'analyseur du flux des anciennes
  versions : il reçoit les morceaux un à un et l'ordre des objets attendus, rend les versions lues,
  et dit si le flux est incomplet ou porte un objet manquant.
- Elles travaillent sur des `Uint8Array` et un `TextDecoder`, pas sur `Buffer`, pour tourner dans
  `workerd`. L'outil garde le lancement des commandes et leur confie ce qu'il reçoit.
- Un seul comportement change : un historique dont le nombre de champs n'est pas un multiple de
  six devient un refus (« historique : illisible »), et aucun enregistrement n'est tiré du paquet
  tronqué. Le NUL de fin que `-z` ajoute n'est pas un champ. Tout le reste est un déplacement, sans
  changement de comportement ni de message.
- Le banc des vrais dépôts gagne un dépôt dont une ancienne version est un fichier binaire portant
  un octet nul, suivie d'une ancienne version qui porte un identifiant désigné.

**Décisions à respecter.** Le module du jugement est déjà importé par l'outil (ADR-0034) : aucun
import nouveau ne franchit une frontière. Aucun double de git : on donne des octets aux fonctions
pures, et ce qui dépend de git se prouve au banc sur un vrai dépôt. Les scénarios de vrai git déjà
verts au banc restent le filet du déplacement et ne sont pas affaiblis.

**Cas limites à couvrir.**

- Découpage de l'historique : aucun enregistrement ; un seul ; plusieurs ; message sur plusieurs
  lignes ; message vide ; nom d'auteur avec caractères accentués ; nombre de champs qui n'est pas
  un multiple de six.
- Objet du flux : contenu texte ; contenu vide ; contenu binaire avec octet nul ; contenu qui
  porte un saut de ligne et une fausse ligne d'en-tête ; objet qui n'est pas un fichier (ignoré,
  mais compté) ; objet `missing` ; en-tête à moins de trois champs.
- Découpage du flux : un seul morceau ; coupé au milieu d'un en-tête ; coupé au milieu d'un
  contenu ; coupé juste avant le saut de ligne final ; un octet à la fois ; fin de flux avant le
  dernier objet attendu ; flux vide alors que des objets sont attendus ; caractère accentué coupé
  entre deux morceaux, dont le texte rendu reste intact.

Chaque test neuf est prouvé par une panne volontaire du code, restauré ensuite.

**Hors périmètre.** Le coût en mémoire de la lecture des anciennes versions sur un gros dépôt.
L'environnement des commandes et la clé d'accès de la personne qui livre. Les refus du contrôle
quand un moyen de lecture manque.

## Critères

- [x] Quand la lecture de l'historique rend un enregistrement auquel il manque des champs, le contrôle d'instance échoue en disant que l'historique n'a pas pu être contrôlé, et aucun enregistrement incomplet n'est jugé   (SC-03a)
- [x] Quand une ancienne version attendue manque à la lecture, le contrôle échoue en disant que les anciennes versions n'ont pas pu être contrôlées   (SC-03b)
- [x] Quand la lecture des anciennes versions s'arrête avant la dernière version attendue, le contrôle échoue en disant que les anciennes versions n'ont pas pu être contrôlées   (SC-03c)
- [x] Quand une ancienne version est un fichier binaire et qu'une autre ancienne version, lue après elle, porte un identifiant désigné, le contrôle échoue en nommant ce second fichier et en disant qu'il s'agit d'une ancienne version   (SC-03d)
