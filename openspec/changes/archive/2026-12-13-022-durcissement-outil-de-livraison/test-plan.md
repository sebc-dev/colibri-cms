## Niveaux

- **Unité, dans `workerd`** (`tests/unit/`) : la logique pure. La composition de l'environnement
  d'une commande (D1), le découpage de l'historique et l'analyseur du flux des anciennes versions
  (D4), les refus du contrôle sans moyen de lecture (D3), et, avec l'exécuteur doublé, la liste des
  commandes de chaque geste et l'environnement que chacune reçoit.
- **Statique, sur de vrais dépôts** (`scripts/batir-site-jetable.mjs` joué par Node au `pretest`,
  jugé par `tests/static/depot-du-client-statique.test.ts`) : ce que les doubles ne peuvent pas dire.
  Une automatisation locale du dépôt ne reçoit pas la clé pendant `depot` ; aucune commande git de
  `controler` ne la reçoit (faux `git` en tête du `PATH`) ; `controler` rend « prêt » sur un dépôt
  préparé avec un fichier d'instance prêt ; une ancienne version binaire est lue sans décalage.
- **Pas d'intégration ni de parcours** : aucune route, aucune liaison de la plateforme, aucun écran.
- **Pas de recette sur compte réel** : le change ne modifie aucune lecture de la plateforme ; le
  § 52 du cahier reste valable.

## Oracle

| Scénario de spec | Oracle |
|---|---|
| La préparation ne confie pas la clé aux commandes du dépôt | banc : le témoin « l'automatisation a tourné » est présent ET son relevé dit la clé absente ; `depot` rend 0 |
| Le contrôle ne confie pas la clé | banc : le relevé du faux `git` porte la lecture des anciennes versions (`cat-file --batch`) ET dit la clé absente pour chaque commande relevée. Unité, en complément : pour chaque commande lancée par `controler` (exécuteur doublé), l'environnement composé ne porte pas la clé |
| L'inventaire ne confie la clé à aucune commande | unité : aucune des commandes lancées, `git` compris, ne reçoit la clé ; l'inventaire porte membres et déclencheur |
| La création de la base et le semis partent sans la clé | unité : l'environnement composé pour `wrangler` ne porte pas la clé |
| Les autres réglages du poste sont transmis | unité : une variable témoin du poste et une variable de `env` sont présentes, la clé absente, y compris quand `env` la passe |
| Sans moyen de lister les fichiers versionnés, le contrôle échoue | unité : code 1, un refus qui nomme les fichiers versionnés, pas de « prêt » |
| Sans moyen de lire les anciennes versions, le contrôle échoue | unité : code 1, un refus qui nomme les anciennes versions, pas de « prêt » |
| Sans moyen de lire l'historique, avec identifiants | unité : code 1, un refus qui nomme l'historique |
| Sans identifiant désigné, l'historique n'est pas exigé | unité : aucun refus au titre de l'historique, code 0 |
| Un point non contrôlé ne masque pas les autres refus | unité : deux refus, le fichier nommé et le point non contrôlé |
| Un historique tronqué est un refus | unité : le découpage refuse un nombre de champs qui n'est pas un multiple de six ; `controler` rend 1 avec un refus qui nomme l'historique, et aucun refus tiré de l'enregistrement tronqué |
| Une ancienne version manquante est un refus | unité : l'analyseur du flux signale l'objet `missing` ; `controler` rend 1 avec un refus qui nomme les anciennes versions |
| Une lecture coupée avant la fin est un refus | unité : fin de flux avant le dernier objet attendu, l'analyseur dit le flux incomplet ; même refus |
| Une ancienne version binaire ne décale pas la lecture | unité : un contenu à octet nul suivi d'un contenu texte, le second est rendu intact. Banc : le dépôt à ancienne version binaire fait échouer `controler` en nommant le fichier qui la suit, « ancienne version » dite |
| Une ancienne version sur la branche des images est lue aussi (scénario modifié) | banc : la sortie nomme le fichier ET dit « ancienne version » |
| Un dépôt préparé avec un fichier d'instance prêt passe le contrôle | banc : `controler` rend 0 et « prêt » sur le dépôt propre, identifiants désignés absents de tout fichier déposé |
| La préparation aboutit pour chaque fichier d'instance | banc : `geste.code === 0` pour le dépôt `a` et pour le dépôt `b` |

**Pourquoi la clé se prouve au banc.** La composition de l'environnement retire toujours la clé :
appliquée à ce que l'exécuteur doublé a relevé, elle rend un environnement sans clé quoi que
l'appelant ait passé. Cet oracle reste donc vert si une commande est lancée sans passer par elle,
ce qui est le cas de la lecture des anciennes versions. Seul un relevé fait par la commande
elle-même le voit : l'automatisation locale pour `depot`, le faux `git` pour `controler`.
L'inventaire, la base et le semis ne lancent leurs commandes que par l'exécuteur de l'outil, sans
`spawn` propre : leur preuve unitaire tient à celle de la composition, prouvée sur ses cas limites.

Chaque oracle s'écrit avant le code : les tickets partent en `tdd`, sauf si `strategie-verif` en
décide autrement pour le déplacement de D4, dont le comportement existe déjà.

Chaque test neuf est prouvé par une panne volontaire du code, restauré ensuite, comme pour les tests
retenus du change 021 (PR #401) : un test qui reste vert sous la panne ne prouve rien.

## Cas limites

**Environnement d'une commande (D1)** : clé absente du poste ; clé présente ; clé passée par `env` ;
`env` vide ; `env` qui retire une autre variable par `undefined` ; poste sans aucune variable.

**Découpage de l'historique (D4)** : aucun enregistrement ; un seul ; plusieurs ; message sur
plusieurs lignes ; message vide ; nombre de champs qui n'est pas un multiple de six (refus, pas un
enregistrement tronqué) ; nom d'auteur avec caractères accentués.

**Flux des anciennes versions (D4)** — partitions sur l'objet, puis bornes sur le découpage du flux :

- objet : contenu texte ; contenu vide (taille 0) ; contenu binaire avec octet nul ; contenu qui
  contient un saut de ligne et une fausse ligne d'en-tête ; objet qui n'est pas un fichier (ignoré,
  mais compté) ; objet `missing` (refus) ; en-tête à moins de trois champs (refus) ;
- flux : un seul morceau ; coupé au milieu d'un en-tête ; coupé au milieu d'un contenu ; coupé juste
  avant le saut de ligne final ; un octet à la fois ; fin de flux avant le dernier objet attendu
  (refus) ; flux vide alors que des objets sont attendus (refus) ;
- caractère accentué coupé entre deux morceaux : le texte rendu est intact.

**Contrôle sans moyen de lecture (D3)** : les quatre combinaisons des deux moyens présents ou
absents, croisées avec la liste d'identifiants vide ou non ; liste faite de chaînes blanches (tenue
pour vide, comme aujourd'hui). Pour `lister` : absent seul, absent avec les deux autres moyens
(les refus s'ajoutent), et absent alors qu'une ancienne version porte un identifiant désigné (elle
est jugée et nommée, le manque aussi).

**Vérifications resserrées du dépôt préparé** : `geste.code === 0` pour les dépôts `a` et `b` ; code
de `controler` égal à 0 sur un dépôt préparé avec un fichier d'instance prêt (le dépôt à
l'historique neutre actuel rend 1 : domaine réservé, compte d'exemple, identifiants désignés écrits
dans le banc déposé) ; « ancienne version » dite pour la branche des images.

**Faux `git` du banc** : il a été appelé (témoin exigé avant de lire le relevé) ; il a relevé
`cat-file --batch` ; le verdict de `controler` est le même avec et sans lui.

## Doubles

- **L'exécuteur de commandes**, déjà doublé par `executeurEnregistre` : il relève commande,
  arguments et environnement. Rien de plus.
- **Les moyens de lecture du contrôle** (`lister`, `historique`, `anciennesVersions`) : des fonctions qui
  rendent une liste, ou absentes. Les tests existants en reçoivent une qui rend une liste vide.
- **Aucun double pour la logique de D4** : elle est pure, on lui donne des octets.
- **Pas de double de git** : ce qui dépend de git se prouve au banc, sur un vrai dépôt. Doubler la
  sortie de `git cat-file` ailleurs que dans l'entrée de l'analyseur serait un sur-mock.
- **`fetch`** n'est pas touché : `interroger` a ses tests (PR #396).

## Zones sans test automatisé

- **Le `spawn` lui-même** de `lancerCommande` et de la lecture des anciennes versions : `workerd` ne
  lance aucune commande. Leur preuve est indirecte et réelle : le banc joue `depot` et `controler`
  par l'outil entier, et les relevés de l'automatisation locale et du faux `git` ne peuvent être
  vrais que si l'environnement composé est bien celui passé à la commande.
- **Le rôle de membre de la procédure** : hors périmètre, à constater à la prochaine livraison
  (cahier de recette, § 52).
- Aucun critère n'appelle un constat humain : rien de visuel, aucun effet sur un compte.
