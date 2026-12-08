## Context

Motivation : voir `proposal.md` — Why. Ce design ne redit que l'état du code qui façonne l'approche.

`scripts/livraison.mjs` est une enveloppe mince (ADR-0034) : la logique décidable vit sous
`src/platform/instance/`, et l'enveloppe ne porte que les accès au poste, reçus en paramètre
(`lire`, `lister`, `executer`, `ecrire`). Les tests injectent ces accès ; l'accès réel `executer` est
la fonction `lancerCommande`, en bas du fichier. Constats lus dans le code le 2026-12-08 :

- `lancerCommande` lance `spawn(commande, args, { env: { ...process.env, ...env } })`. La commande
  `wrangler` est cherchée dans le `PATH` du poste. Quand elle manque, l'événement `error` rend
  `{ code: 1, stderr: 'spawn wrangler ENOENT' }`, et `plateforme-de-livraison.ts` traduit tout code
  non nul par « La connexion n'a pas accès au compte … ».
- `inventaire` lance quatre lectures. Deux passent par `wrangler` (`secret list`, `d1 list`), une
  par `curl` avec `$CLOUDFLARE_API_TOKEN` (les membres), une par `gh` (les collaborateurs). Comme
  l'environnement du poste est transmis entier, `wrangler` reçoit aussi `CLOUDFLARE_API_TOKEN` et
  s'en sert à la place de sa connexion : la clé doit donc porter « Workers Scripts » et « D1 ».
- `inventaire` passe `declencheur: null` à `composerLInventaire`, qui écrit « non relevé ».
- `inventaire` écrit `${depot}/inventaire-${jour}.md`, donc dans le clone du dépôt du client.
- `preparerLeDepot` n'emploie l'identité neutre (`Livraison ColibriCMS`,
  `livraison@colibri.invalid`) que si `git config user.name` est vide dans le clone ; sinon les
  enregistrements portent l'identité du poste.
- `controler` lit les fichiers que rend `lister` (`git ls-files`) ; il ne lit pas l'historique.

Contraintes : ADR-0034 (valeurs d'instance, enveloppe mince), ADR-0035 (Worker unique nommé
`colibri-cms` dans le compte du client), ADR-0005 (lieux des clés, repris par l'inventaire),
invariant `I8` (les valeurs d'instance vivent dans `instance.json`). Les tests de l'outil tournent
dans `workerd` (ADR-0014) : les modules Node absents de `workerd` se chargent à l'usage, comme
`node:os` aujourd'hui.

## Goals / Non-Goals

**Goals :**

- Les cinq défauts de comportement relevés par l'épreuve sont corrigés, chacun vérifiable par un
  test qui injecte les accès, sans compte réel.
- La logique décidable neuve (jugement de l'emplacement, lecture de l'horaire, contrôle de
  l'historique) vit sous `src/platform/instance/`, pas dans l'enveloppe.
- `docs/livraison.md` perd ses contournements dans le même change que le code qui les rend inutiles.

**Non-Goals :**

- Trancher entre clé d'utilisateur et clé du compte pour les adresses (hors périmètre, voir le
  proposal).
- Comparer l'horaire en service à celui que le dépôt prévoit : l'inventaire le relève, la personne
  qui livre le lit.
- Remplacer `wrangler` par des appels directs à la plateforme pour les secrets et les bases.
- Réécrire l'historique d'un dépôt déjà livré, ou offrir un geste qui le fasse.
- Relever par l'outil les colonnes « au nom de » et « où la valeur est rangée » : elles restent un
  constat de la personne qui livre.

## Decisions

### D1 — La commande de la plateforme est résolue depuis le clone du produit

`lancerCommande` remplace la commande `wrangler` par le chemin
`<racine du produit>/node_modules/.bin/wrangler`, la racine étant déduite de l'emplacement de
`scripts/livraison.mjs` (`import.meta.url`). Les autres commandes (`git`, `gh`, `curl`, `sh`) restent
cherchées dans le `PATH` : ce sont des outils du poste, pas du produit.

La résolution vit dans l'accès réel, pas dans la logique : les modules sous `src/platform/instance/`
continuent de demander `'wrangler'`, et leurs tests n'ont pas à changer pour cela.

*Écarté :* `npx wrangler` — plus lent, et peut télécharger une autre version que celle du verrou.
*Écarté :* ajouter `node_modules/.bin` au `PATH` transmis — fonctionne, mais masque une installation
absente derrière un `wrangler` global d'une autre version.

### D2 — Une commande introuvable est un résultat distinct

Le résultat d'`executer` gagne un champ facultatif `introuvable: true`, posé par `lancerCommande`
quand `spawn` échoue par `ENOENT`. Les appelants le lisent avant d'interpréter le code de sortie :
`plateforme-de-livraison.ts` (gestes `base` et `semer`) et le geste `inventaire` rendent alors « La
commande « <nom> » est introuvable sur ce poste », avec, pour `wrangler`, l'invitation à jouer
`npm ci` dans le clone du produit. Le message « La connexion n'a pas accès au compte » reste réservé
aux codes de sortie non nuls d'une commande qui a bien été lancée.

*Écarté :* reconnaître `ENOENT` dans le texte de `stderr` — fragile, et dépendant de la langue du
système.

### D3 — L'emplacement de l'inventaire est jugé avant toute lecture

L'appel devient `inventaire <dépôt> <adresse du client> --sortie <dossier>`. `--sortie` est
obligatoire ; son absence rend le code d'usage 2, comme les autres gestes.

Le jugement tient en une question posée au poste : le dossier désigné est-il dans un arbre de
travail git ? L'accès `executer` lance `git -C <dossier> rev-parse --is-inside-work-tree`. Une
réponse « true » refuse ; un dossier inexistant refuse aussi, en le disant (l'outil ne crée pas de
dossier). Ce contrôle couvre d'un seul geste le clone du client, le clone du produit et tout autre
dépôt, y compris par un lien symbolique, puisque git résout le chemin lui-même.

Le jugement précède les quatre lectures : un refus ne fait partir aucune commande vers la
plateforme. L'emplacement est toujours passé à `git` comme un argument distinct, jamais interpolé
dans une chaîne de shell. Le fichier de l'inventaire est écrit lisible de son seul propriétaire
(`security-review.md`, M8 et M9).

*Écarté :* comparer les chemins résolus du dossier et du clone du client — ne couvre pas le clone du
produit, d'où une version étiquetée embarquerait un inventaire enregistré par mégarde.
*Écarté :* écrire par défaut dans le dossier courant — c'est le clone du produit.

### D4 — La clé de l'intégrateur est retirée de l'environnement de `wrangler`

`executer` accepte déjà une surcharge d'environnement. Elle gagne une convention : une clé dont la
valeur est `undefined` est **retirée** de l'environnement transmis. `inventaire` lance ses deux
lectures `wrangler` avec `{ CLOUDFLARE_ACCOUNT_ID: compte, CLOUDFLARE_API_TOKEN: undefined }` :
`wrangler` se sert alors de sa connexion (`wrangler login`), celle que la procédure fait déjà rejouer
après l'invitation. La lecture des collaborateurs par `gh` part elle aussi sans la clé, dont elle n'a
pas l'usage. Seules les deux lectures de la plateforme qui l'emploient la reçoivent
(`security-review.md`, M2).

Les gestes `base` et `semer` ne changent pas : ils ne demandent aucune clé, et la procédure ne leur
en fait pas poser.

Conséquence sur la procédure : la clé créée au geste 6 porte deux permissions en lecture, « Account
Settings » et « Workers Scripts », au lieu de trois (« D1 » disparaît).

### D5 — L'horaire du déclencheur est lu sur la plateforme, par la clé

Une cinquième lecture s'ajoute à `inventaire`, par la clé, à côté de la lecture des membres :
`GET /accounts/<compte>/workers/scripts/colibri-cms/schedules`.

La lecture des membres compose aujourd'hui l'en-tête d'autorisation dans la ligne de commande de
`curl` : la valeur de la clé est lisible dans la liste des processus du poste le temps de l'appel.
La lecture neuve ne reprend pas ce modèle, et la lecture des membres est corrigée dans le même
ticket : les deux passent par un accès neuf de l'enveloppe, `interroger(chemin)`, qui lit la clé dans
l'environnement et interroge la plateforme depuis le processus de l'outil (`fetch`), sans qu'aucune
valeur de clé entre dans un argument de commande (`security-review.md`, M1). `curl` n'est plus une
commande dont l'inventaire a besoin. Le nom du Worker est le
nom commun à toutes les instances (ADR-0034, ADR-0035). Aucune constante ne le porte aujourd'hui
sous `src/platform/instance/` : il n'est écrit que dans `wrangler.astro.jsonc`. Le ticket pose une
constante `NOM_DU_WORKER` à côté de `NOM_DE_LA_BASE`, dans `plateforme-de-livraison.ts`, et un test
statique vérifie qu'elle vaut le `name` de `wrangler.astro.jsonc`.

La réponse est lue strictement, comme les autres : une forme non reconnue rend l'inventaire
illisible et arrête le geste. Une liste vide donne « aucun déclencheur en service » ; plusieurs
horaires sont tous écrits. `composerLInventaire` reçoit donc une liste, et le champ `declencheur` de
ses observations change de `string | null` à une liste de chaînes.

**À confirmer par le ticket qui porte D5**, contre la référence de l'API de Cloudflare puis sur le
compte de recette : le chemin exact de la lecture, la forme de sa réponse, et la permission
minimale. `wrangler` 4.129.0 n'offre aucune lecture des déclencheurs (`wrangler triggers` ne sait que
`deploy`), ce qui écarte la voie de la connexion.

*Écarté :* recopier l'horaire de la configuration du dépôt du client — l'inventaire dirait ce qui est
prévu. L'épreuve a changé l'horaire à la main dans le tableau de bord ; seul le relevé sur la
plateforme aurait vu un oubli. Décidé avec l'humain le 2026-12-08.
*Écarté :* `wrangler auth token` pour interroger la plateforme avec le jeton de la connexion — ferait
passer par l'outil un jeton bien plus large que la clé.

### D6 — L'identité neutre est imposée par l'environnement de git

`preparerLeDepot` pose toujours l'identité neutre, par les variables `GIT_AUTHOR_NAME`,
`GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` et `GIT_COMMITTER_EMAIL` transmises à chaque `git commit`.
Ces variables l'emportent sur toute configuration, du poste comme du clone, et sur les mêmes
variables déjà présentes dans l'environnement du poste. Le test conditionnel sur `user.name`
disparaît. L'identité neutre devient une constante exportée de
`src/platform/instance/depot-du-client.ts`, que les tests et le contrôle peuvent lire.

*Écarté :* `-c user.name=… -c user.email=…` seuls — une variable `GIT_AUTHOR_NAME` du poste passerait
devant.
*Écarté :* donner l'identité du client en option — attribue au client des enregistrements qu'il n'a
pas posés. Décidé avec l'humain le 2026-12-08.

Les publications de l'éditrice ne sont pas concernées : le Worker dépose par l'API de la forge, sans
nommer d'auteur, et la forge attribue l'enregistrement au titulaire de la clé du dépôt, le client.

### D7 — Le contrôle lit l'historique par un accès neuf, et le juge dans la logique

L'enveloppe gagne un accès `historique(depot)`, qui lance
`git -C <dépôt> log --all --format=<gabarit>` avec un gabarit à séparateurs sans ambiguïté (octets
nuls) et rend, par enregistrement : son identifiant abrégé, le nom et l'adresse de l'auteur, ceux de
la personne qui l'a posé, et le message. `--all` couvre la branche principale, la branche des images
et les références de suivi. La lecture prend les champs bruts, ceux que `.mailmap` ne réécrit pas,
et ignore les objets de remplacement : le contrôle juge ce qui est réellement enregistré
(`security-review.md`, M4).

Le jugement vit dans `src/platform/instance/controle.ts`, à côté de
`controlerLesFichiersVersionnes`, avec la même comparaison insensible à la casse et la même forme de
refus : `champ` désigne l'enregistrement (« historique, enregistrement <identifiant> »), `motif`
nomme l'identifiant trouvé, tel que reçu de l'appel, et l'endroit (auteur, personne qui l'a posé,
message). Aucun contenu lu dans l'historique n'est recopié sur la sortie (`security-review.md`, M5).

Deux cas limites, tranchés ici :

- un dépôt sans aucun enregistrement n'a pas d'historique à refuser : `git log` y échoue, l'accès le
  reconnaît (aucune référence) et rend une liste vide ;
- tout autre échec de lecture est un refus, par symétrie avec un fichier illisible : un historique
  non lu ne passe pas pour propre.

**Les anciennes versions des fichiers** (décidé avec l'humain le 2026-12-08). Un second accès,
`anciennesVersions(depot)`, rend chaque contenu enregistré dans l'historique : la liste des objets
atteignables depuis toutes les références (`git rev-list --all --objects`), puis le contenu de chaque
fichier (`git cat-file --batch`), une seule fois par contenu distinct, avec le chemin sous lequel il
a été enregistré. La logique leur applique le jugement des fichiers versionnés, sans le dupliquer :
même recherche des identifiants, mêmes formes de clé. Un contenu identique à celui d'un fichier
versionné courant n'est pas rejugé, pour ne pas doubler chaque refus. Le refus nomme le chemin et
dit « ancienne version » ; pour une clé, il garde le numéro de ligne et ne recopie rien.

L'auteur, la personne qui a posé l'enregistrement et le message ne sont lus qu'avec `--proscrire` :
seuls des identifiants s'y cherchent. Les anciennes versions sont toujours lues, parce que la
recherche des clés d'accès ne dépend pas de cette liste.

*Écarté :* ne lire que la branche principale — la préparation pose aussi un enregistrement sur la
branche des images.
*Écarté :* `git log --all -p` et la lecture des différences — une différence ne montre que les lignes
changées, avec un format à interpréter ; les contenus entiers se jugent par la fonction existante.
*Écarté :* exclure les images de la lecture — la règle des fichiers versionnés est « quel qu'il
soit », et un tri par extension se contourne.

### Aucun ADR nouveau

Aucune de ces décisions ne change la cible de déploiement, le lieu d'une clé ni une frontière du
modèle. Elles corrigent l'outil dans le cadre des ADR-0034 et 0035. Le changement de permissions de
la clé de l'inventaire (D4, D5) s'écrit dans `docs/livraison.md`, qui fait foi pour la procédure.

## Architecture

**Éléments touchés (FQN) :**

- `colibri-cms.worker.platform` — `src/platform/instance/` : `plateforme-de-livraison.ts` (D2),
  `inventaire.ts` (D5), `controle.ts` (D7), `depot-du-client.ts` (D6).
- `integrateur` — acteur dont les relations décrivent les gestes de l'outil.
- `scripts/livraison.mjs` n'est rattaché à aucun élément par `sourceDir` : il figure dans le modèle
  par des commentaires de trace de `docs/architecture/context.c4`.

**Relations ajoutées / retirées :** aucune entre éléments du code ; aucun import ne franchit une
frontière nouvelle. Le geste `inventaire`, livré par le change 020, n'a pas de relation au modèle
alors qu'il lit le compte du client et le dépôt. Le ticket qui porte D5 ajoute dans `context.c4` la
relation `integrateur -> colibri-cms.worker 'relève l'inventaire de livraison (noms des clés,
déclencheur), en membre retiré à la livraison'` et son commentaire de trace, puis valide par
`likec4 validate --no-layout --json --project colibri-cms docs/architecture`.

## Risks / Trade-offs

- [Le chemin ou la forme de la lecture des déclencheurs diffère de ce que D5 suppose] → le ticket
  commence par la confirmer contre la référence de l'API et sur le compte de recette, avant d'écrire
  le test ; la lecture stricte fait échouer le geste plutôt que d'écrire un inventaire faux.
- [`wrangler` sans la clé exige une connexion ouverte au moment de l'inventaire] → c'est déjà le cas
  pour `base` et `semer` ; la procédure fait rejouer `wrangler login` après l'invitation, et
  l'inventaire se joue avant `wrangler logout`. Une connexion absente donne le message d'accès
  existant.
- [Le rôle de membre de l'intégrateur, « D1 Admin » et « Administrator Read Only », ne suffit pas à
  `wrangler secret list` par la connexion] → l'épreuve a joué cette même commande par la connexion
  au geste 4 de la procédure ; à reconstater sur le compte de recette.
- [L'instance témoin, livrée avec des enregistrements au nom du poste, sera refusée par le contrôle]
  → accepté avec l'humain le 2026-12-08 ; comptes de test, pas de relivraison prévue. Le refus nomme
  chaque enregistrement en cause.
- [Un dépôt de client à long historique rend le contrôle plus lent] → une seule commande `git log`,
  lue en mémoire ; l'historique d'un site vitrine reste petit. Pas de lecture sans `--proscrire`.
- [Le changement d'appel de `inventaire` casse une habitude] → un seul utilisateur, l'intégrateur ;
  le message d'usage donne la forme neuve, et `docs/livraison.md` change dans le même change.
- [La lecture des anciennes versions allonge le contrôle : la branche des images porte chaque image
  publiée, de l'ordre du mégaoctet chacune] → une lecture par contenu distinct, en flux, sans tout
  garder en mémoire ; le ticket mesure le contrôle sur le dépôt de recette et note la durée. La
  branche des images est élaguée par la publication, ce qui borne son historique.
- [Un refus sur une ancienne version ne se corrige pas dans un dépôt déjà envoyé : l'historique de
  la forge ne se réécrit pas] → `docs/livraison.md` dit quoi faire selon le cas : avant le premier
  envoi, rejouer la préparation sur un clone neuf ; après, pour une clé, la révoquer chez son
  émetteur et en créer une autre. Le contrôle refusera toujours ce dépôt : c'est voulu, le refus
  reste le signal.
- [Une chaîne qui a la forme d'une clé sans en être une, dans une ancienne version] → même
  comportement que pour les fichiers versionnés ; le refus nomme le fichier et la ligne.
- [Un identifiant à proscrire très court donne de faux refus dans des messages d'enregistrement] →
  même comportement que pour les fichiers ; la liste à proscrire est choisie par l'intégrateur.

## Migration Plan

Aucune donnée ni instance en service n'est touchée. L'outil vit dans le clone du produit de
l'intégrateur : la version suivante du produit porte les corrections. `docs/livraison.md` et le § 51
de `docs/cahier-de-test.md` changent avec les tickets qui retirent chaque contournement, pas avant.
Retour arrière : revenir à la version précédente du produit.
