# 01 — La clé d'accès de la personne qui livre n'est confiée à aucune commande

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `scripts/batir-site-jetable.mjs`, `tests/unit/inventaire-de-livraison.test.ts`, `tests/unit/plateforme-de-livraison.test.ts`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

La personne qui livre fournit sa clé d'accès à la plateforme dans la variable
`CLOUDFLARE_API_TOKEN` de son poste. Seules deux lectures de l'inventaire en ont l'usage (les
membres du compte et l'horaire du déclencheur), et l'outil les fait lui-même, sans lancer de
commande. Après ce ticket, aucune commande que l'outil de livraison lance ne reçoit cette clé, quel
que soit le geste. Une automatisation locale du dépôt du client, déclenchée par un geste de l'outil,
ne peut donc plus la lire (FR-098, SC-013).

**État du code.** L'outil lance ses commandes par une fonction unique, qui pose l'environnement du
poste, applique celui que l'appelant passe, puis retire les variables valant `undefined`. Le retrait
de la clé est donc à la charge de chaque appelant. Trois appels le font (les deux lectures de
l'inventaire par la commande de la plateforme, et celle par la commande de la forge). Les autres
non : toutes les commandes git de la préparation du dépôt, son enregistrement compris ; la question
posée à git avant d'écrire l'inventaire ; la commande de la plateforme pour créer la base et semer
la première adresse ; les commandes git qui lisent le dépôt pendant le contrôle d'instance. La
lecture des anciennes versions par le contrôle lance `git cat-file --batch` par son propre
lancement, sans passer par la fonction unique.

**Ce que ce ticket livre :**

- L'environnement d'une commande est composé par une fonction pure et exportée : elle part de
  l'environnement du poste, applique celui de l'appelant, retire les `undefined`, puis retire
  toujours la clé, même si l'appelant l'a passée. Aucune liste d'exceptions : aucune commande n'a
  l'usage de la clé.
- La fonction unique de lancement emploie cette composition. La lecture des anciennes versions
  garde son lancement direct (elle lit un flux), mais prend son environnement de la même
  composition.
- Les retraits faits appel par appel deviennent redondants et sont retirés.
- Le banc des vrais dépôts gagne deux relevés, faits avec une clé factice posée sur le poste
  simulé. Un : une automatisation locale (un script `pre-commit`) posée dans les clones qu'il
  prépare écrit, dans un fichier hors du dépôt, qu'elle a tourné et si la clé lui est parvenue. Le
  banc règle `core.hooksPath` dans le clone pour que le poste ne puisse pas la désactiver. Deux :
  pendant le contrôle d'instance, un faux `git` placé en tête du `PATH` écrit hors du dépôt ses
  arguments et si la clé lui est parvenue, puis passe la main au vrai `git`, désigné par son chemin
  absolu, avec les mêmes arguments, la même entrée et le même environnement.
- La valeur de la clé factice est composée à l'exécution, pour que le contrôle des secrets du
  produit ne la prenne pas pour une vraie clé.
- `docs/livraison.md` dit que la clé n'est confiée à aucune commande, et que créer la base et semer
  la première adresse passent par la connexion à la plateforme, clé présente ou non.

**Ce que la preuve doit tenir.** La composition retire toujours la clé : appliquée à ce qu'un
exécuteur doublé a relevé, elle rend un environnement sans clé quoi que l'appelant ait passé. Un
test unitaire de ce genre reste donc vert si une commande est lancée à côté de la composition. La
préparation et le contrôle se prouvent pour cette raison au banc, par ce que la commande a
réellement reçu. Chaque relevé du banc exige d'abord son témoin : l'automatisation a tourné ; le
faux `git` a relevé la lecture des anciennes versions (`cat-file --batch`). Sans témoin, le test
échoue au lieu de prouver par le vide. Le verdict du contrôle doit être le même avec et sans le faux
`git`. L'inventaire, la création de la base et le semis ne lancent leurs commandes que par
l'exécuteur de l'outil : leur preuve est unitaire et tient à celle de la composition, à prouver sur
ses cas limites (clé absente du poste, présente, passée par l'appelant, environnement de l'appelant
vide, autre variable retirée par `undefined`, poste sans aucune variable).

Chaque test neuf est prouvé par une panne volontaire du code, restauré ensuite : un test qui reste
vert sous la panne ne prouve rien.

**Dérogation déclarée.** Un test existant de l'inventaire exige que l'environnement passé à la
commande de la plateforme et à celle de la forge porte la clé à `undefined`. Ces entrées
disparaissent des appels. Ce test est retouché pour juger l'environnement composé (la clé absente) :
l'exigence reste, sa forme change. Aucune autre assertion existante n'est retirée.

**Décisions à respecter.** Les appels des gestes ne changent pas. Les messages existants et le
format de l'inventaire ne changent pas. Les tests tournent dans `workerd` et ne peuvent lancer
aucune commande (ADR-0014) : ce qui lance des commandes se prouve par le banc, joué par Node avant
les tests, dont le test statique juge la consigne.

**Hors périmètre.** Les autres secrets du poste (accès à la forge), que leurs commandes emploient
légitimement. Le rôle de membre que la procédure demande pour la clé, qui se constate à une
livraison. Les refus du contrôle d'instance et la logique de lecture de l'historique et des
anciennes versions, traités par d'autres tickets.

## Critères

- [x] La préparation du dépôt du client, jouée sur un poste où la clé d'accès est fournie et sur un dépôt qui porte une automatisation locale déclenchée à chaque enregistrement, aboutit, et cette automatisation n'a pas reçu la clé   (SC-01a)
- [x] Le contrôle d'instance, joué sur un poste où la clé d'accès est fournie, ne confie la clé à aucune commande lancée pour lire le dépôt, son historique ou ses anciennes versions   (SC-01b)
- [x] L'inventaire, lancé alors que la clé d'accès est fournie, ne confie la clé à aucune commande qu'il lance, celle qui juge l'emplacement désigné comprise, et porte les membres du compte et l'horaire du déclencheur   (SC-01c)
- [x] Quand la base est créée, ou la première adresse autorisée semée, sur un poste où la clé d'accès est fournie, la commande de la plateforme part sans cette clé et agit par la connexion   (SC-01d)
- [x] Une commande lancée par l'outil sur un poste où la clé d'accès est fournie reçoit les autres réglages du poste, sans la clé   (SC-01e)
