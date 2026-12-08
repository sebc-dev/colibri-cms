# 08 — L'inventaire de livraison se produit sur un compte réel avec une clé limitée à deux lectures

**Bloqué par :** 01, 02, 03, 04
**Vérif :** observé
**Fichiers :** `docs/cahier-de-test.md`, `docs/livraison.md`

## Ce que ça livre

La preuve, sur un vrai compte de la plateforme, que l'inventaire de livraison se produit tel que la
procédure l'écrit désormais : sans réglage du poste, à un emplacement désigné hors de tout dépôt,
avec la connexion `wrangler` pour les secrets et les bases, et une clé d'accès de l'intégrateur qui
ne porte que deux permissions en lecture, « Account Settings » et « Workers Scripts ».

**Pourquoi un ticket observé.** Aucun test ne peut créer une clé d'accès de la plateforme ni
vérifier ce que ses permissions ouvrent. Les tickets précédents prouvent le comportement de l'outil
sur des doubles ; celui-ci prouve que la plateforme répond comme les doubles le supposent.

**Où et par qui** (décidé avec l'humain le 2026-12-08). Sur le **compte de recette**, celui du
serveur de recette `colibri.sebc.dev`, dont le Worker principal s'appelle `colibri-cms` et la base
`colibri`, comme chez un client. L'épreuve se joue à deux :

- *l'humain* rejoue `wrangler login` sur le poste, puis crée dans son profil Cloudflare une clé
  limitée au compte de recette, avec les deux permissions en lecture et une fin au lendemain ; il la
  dépose dans un fichier lisible de lui seul, sans la faire passer par l'historique de commandes ;
- *l'agent* lance `inventaire` sur un clone du dépôt de recette, avec un fichier d'instance qui
  désigne le compte de recette, en désignant un dossier hors de tout dépôt, sur un `PATH` qui ne
  contient pas `node_modules/.bin` ; il relève la sortie et le fichier produit ;
- *l'humain* révoque la clé et supprime son fichier.

**Ce que ce ticket livre** :

- Un cas ajouté à la section « Livraison » de `docs/cahier-de-test.md`, avec son verdict daté : la
  commande jouée, les deux permissions de la clé, et ce que l'inventaire porte (membres du compte,
  horaire du déclencheur, secrets posés, base).
- Le constat que la clé à deux lectures suffit. Si elle ne suffit pas, le constat dit quelle
  lecture a été refusée et par quel message ; `docs/livraison.md` n'est corrigé qu'après décision de
  l'humain sur les permissions.
- Le constat que le rôle de membre de la procédure (« D1 Admin » et « Administrator Read Only »)
  n'a pas pu être éprouvé ici, l'humain étant propriétaire du compte de recette : ce point reste à
  constater à la prochaine livraison, et le cas du cahier le dit.

**Preuve attendue.** La sortie réelle de la commande, le fichier d'inventaire produit (sans valeur
de clé, par construction), et la liste des commandes lancées. La valeur de la clé n'apparaît dans
aucune preuve ; aucune capture ne montre un écran de création de clé.

**Hors périmètre** : jouer l'épreuve sur les comptes témoins, où l'intégrateur n'a plus aucun
accès ; éprouver la forme de la clé des adresses (clé d'utilisateur ou clé du compte) ; rejouer
l'épreuve de révocation.

**Références** : ADR-0035, ADR-0036 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`,
`docs/cahier-de-test.md`.

## Critères

- [ ] L'inventaire lancé avec une connexion qui donne accès au compte du fichier d'instance, et une clé d'accès qui ne porte que la lecture des réglages du compte et la lecture des Workers, est produit, avec les membres du compte et l'horaire du déclencheur   (SC-08a)
