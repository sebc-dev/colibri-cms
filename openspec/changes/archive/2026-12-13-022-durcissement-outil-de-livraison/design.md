## Context

Voir `proposal.md` — Why pour la motivation. État du code de `main` (`6a89173`) :

- `scripts/livraison.mjs` lance ses commandes par `lancerCommande(commande, args, env)`, qui fusionne
  `env` par-dessus l'environnement du poste et retire les variables valant `undefined`. Le retrait de
  `CLOUDFLARE_API_TOKEN` est donc à la charge de chaque appelant. Trois appelants le font (`wrangler`
  et `gh` dans `inventaire`). Les autres non : le helper `git` et le `commit` de `preparerLeDepot`,
  la question à git de `inventaire`, `wrangler` dans `base` et `semer`
  (`src/platform/instance/plateforme-de-livraison.ts`), et `lireLesAnciennesVersions`, qui lance
  `git cat-file --batch` par son propre `spawn`, sans passer par `lancerCommande`.
- `controler` ne lit l'historique que si `acces.historique` est une fonction, et les anciennes
  versions que si `acces.anciennesVersions` en est une. L'enveloppe réelle fournit les deux ; le
  manque ne se voit qu'avec une enveloppe incomplète, mais il rend alors « prêt » à tort.
- Les tests tournent dans `workerd` (ADR-0014) : ils ne peuvent lancer aucune commande. Ce qui lance
  des commandes n'est donc prouvé que par le banc `scripts/batir-site-jetable.mjs`, joué par Node au
  `pretest`, dont `tests/static/depot-du-client-statique.test.ts` juge la consigne `resultat.json`.
- La lecture des membres et celle du déclencheur passent par `interroger`, un `fetch` de l'outil :
  aucune commande n'a l'usage de la clé.

## Goals / Non-Goals

**Goals :**

- Retirer la clé d'un seul endroit, par défaut, pour toute commande présente et future.
- Faire échouer `controler` fermé quand un moyen de lecture manque.
- Rendre testable dans `workerd` la logique de lecture aujourd'hui prise dans des fonctions qui
  lancent des commandes, sans changer ce qu'elle fait.
- Prouver sur de vrais dépôts ce que les doubles ne peuvent pas dire.

**Non-Goals :**

- Retirer d'autres secrets du poste (`GH_TOKEN` et voisins) : `gh` et `git` en ont l'usage.
- Changer le format de l'inventaire, les messages existants ou l'appel d'un geste.
- Traiter le coût mémoire de la lecture des anciennes versions sur un gros dépôt (finding
  error-handling-F-2 du ticket 07, écarté) : aucun dépôt de client n'en approche.

## Decisions

**D1 — La clé est retirée dans `lancerCommande`, pour toute commande, sans exception.**
L'environnement d'une commande est composé par une fonction pure, exportée, qui part de
l'environnement du poste, applique `env`, retire les `undefined`, puis retire toujours
`CLOUDFLARE_API_TOKEN`, même si l'appelant l'a passé dans `env`. Aucune commande n'en a l'usage
(voir Context), donc aucune liste d'exceptions. Les `CLOUDFLARE_API_TOKEN: undefined` des appelants
deviennent redondants et sont retirés.
*Alternative écartée* : compléter appel par appel. C'est le modèle actuel, et quatre appels sur sept
ont été oubliés en trois tickets ; un huitième le serait aussi.
*Conséquence assumée* : `base` et `semer` n'agissent plus par la clé si elle est sur le poste.
`docs/livraison.md` leur fait déjà employer la connexion ; la spec le dit désormais.

**D2 — `lireLesAnciennesVersions` passe par le même environnement.** Son `spawn` de
`git cat-file --batch` reste direct (il lit un flux, `lancerCommande` rend une chaîne), mais son
environnement vient de la fonction de D1.

**D3 — `controler` exige ses moyens de lecture et refuse sans eux.** `anciennesVersions` manquant :
refus `anciennes versions : non contrôlées`, toujours. `historique` manquant : refus
`historique : non contrôlé`, seulement si des identifiants sont désignés (il n'est lu que dans ce
cas). `lister` manquant : refus `fichiers versionnés : non contrôlés`, toujours ; c'est le point qui
cherche les identifiants et les clés dans le dépôt tel qu'il sera envoyé. Sans `lister`, aucun
fichier courant n'est connu : toutes les anciennes versions lues sont jugées, sans rien écarter. Le
refus s'ajoute aux autres, il ne les remplace pas, et le geste rend le code 1.
*Alternative écartée* : lever un `TypeError`, comme `inventaire` pour un accès requis. Le contrôle
rend une liste de refus que la personne qui livre lit ; une exception couperait les autres refus et
sortirait de ce format.
*Effet sur les tests existants* : le harnais `depotEnMemoire` de
`tests/unit/controle-d-instance-depot.test.ts` et les tests du contrôle écrits au change 020
fournissent un accès sans ces deux moyens. Ils reçoivent des doublures qui rendent une liste vide.
Les tests du contrôle qui ne passent que « lire » reçoivent de même une doublure de `lister`.
C'est une retouche de tests existants, sans assertion retirée : chaque ticket qui porte une part de
D3 la déclare en dérogation, pour que le run ne la prenne pas pour une neutralisation.

**D4 — La logique de lecture sort de l'outil, en fonctions pures.** Deux fonctions rejoignent
`src/platform/instance/controle.ts`, à côté du jugement qu'elles alimentent :

- le découpage de la sortie de `git log -z` en enregistrements (paquets de six champs) ;
- l'analyseur du flux de `git cat-file --batch` : il reçoit les morceaux un à un et l'ordre des
  objets attendus, rend les versions lues, et dit si le flux est incomplet ou porte un objet
  manquant.

Elles travaillent sur des `Uint8Array` et un `TextDecoder`, pas sur `Buffer`, pour tourner dans
`workerd`. `scripts/livraison.mjs` garde le lancement des commandes et leur confie ce qu'il reçoit.
Le comportement change sur un seul point : un historique dont le nombre de champs n'est pas un
multiple de six devient un refus (`historique : illisible`), alors que la boucle actuelle ignore
l'enregistrement tronqué sans rien dire. Le NUL de fin que `-z` ajoute n'est pas un champ. Tout le
reste est un déplacement, prouvé par les scénarios de vrai git déjà verts au banc.
*Conformité* : `src/platform/instance/` est déjà l'adaptateur de l'instance, importé par l'outil
(ADR-0034) ; aucun import nouveau ne franchit une frontière. `I19` n'est pas concerné.

**D5 — La preuve sur de vrais dépôts passe par le banc.** `scripts/batir-site-jetable.mjs` gagne :

- une automatisation locale (un script `pre-commit`) posée dans les clones qu'il prépare, qui écrit
  dans un fichier hors du dépôt si `CLOUDFLARE_API_TOKEN` lui est parvenue ; le banc joue `depot` avec
  une clé factice sur le poste simulé et consigne ce relevé ;
- un faux `git`, posé en tête du `PATH` pendant que le banc joue `controler` avec la clé factice sur
  le poste simulé : il écrit dans un fichier hors du dépôt ses arguments et si
  `CLOUDFLARE_API_TOKEN` lui est parvenue, puis passe la main au vrai `git`, désigné par son chemin
  absolu. Il relève ainsi chaque commande git du contrôle, celle de D2 comprise, qui ne passe pas
  par `lancerCommande` : la preuve unitaire ne peut pas la voir (voir `test-plan.md`) ;
- un dépôt que le contrôle accepte en entier. Le code de `controler` sur le dépôt à l'historique
  neutre est déjà consigné, et il vaut 1 (relevé du 2026-12-09) pour trois raisons étrangères à
  l'historique : le fichier d'instance d'essai porte un domaine réservé et un compte d'exemple, et
  les identifiants à proscrire sont écrits en clair dans `scripts/batir-site-jetable.mjs`, que la
  préparation dépose. Le banc prépare donc un dépôt avec un fichier d'instance prêt, et compose à
  l'exécution les identifiants qu'il désigne à ce contrôle, pour qu'aucun fichier déposé ne les
  porte ; le test exige le code 0 ;
- un dépôt dont une ancienne version est un fichier binaire portant un octet nul, suivie d'une
  ancienne version qui porte un identifiant désigné.

Les valeurs factices sont composées à l'exécution, comme la clé factice du ticket 07, pour ne pas
déclencher le contrôle des secrets du produit lui-même.

**D6 — Aucun ADR.** Rien de structurant : D1 applique la parade M2 de la revue de sécurité du
change 021, D3 étend « illisible = refus », déjà dans la spec vivante.

## Architecture

**Éléments touchés (FQN) :**

- `colibri-cms.worker.platform` — `src/platform/instance/controle.ts` (D4).
- `scripts/livraison.mjs` et `scripts/batir-site-jetable.mjs` ne sont rattachés à aucun élément par
  `sourceDir` : ils figurent dans le modèle par des commentaires de trace de
  `docs/architecture/context.c4`.

**Relations ajoutées / retirées :** aucune. Aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Une personne faisait agir `base` ou `semer` par sa clé, sans connexion] → Le geste échoue avec le
  message d'accès au compte existant, qui nomme la connexion. `docs/livraison.md` le dit.
- [D4 déplace un analyseur de flux : une régression y serait silencieuse] → Les scénarios de vrai git
  du banc (tickets 06 et 07 du change 021) restent le filet ; les tests unitaires de D4 sont écrits
  avant le déplacement, contre le comportement attendu.
- [La retouche des tests existants de D3 bloque le run, qui refuse toute ligne de test retirée] → Le
  ticket déclare la dérogation ; la retouche se limite à ajouter des doublures.
- [Le `pre-commit` du banc ne se déclenche pas si un réglage du poste désactive les automatisations
  locales] → Le banc pose `core.hooksPath` dans le clone qu'il prépare et consigne que
  l'automatisation a bien tourné ; le test exige ce témoin avant de lire le relevé de la clé, sinon
  il prouverait par le vide.
- [Le faux `git` fausse le contrôle, ou n'est pas appelé et prouve par le vide] → Il ne fait que
  relever puis lancer le vrai `git` avec les mêmes arguments, la même entrée et le même
  environnement. Le test exige que son relevé porte la lecture des anciennes versions
  (`cat-file --batch`) avant de lire ce qu'il dit de la clé.
- [Le refus d'un historique tronqué (D4) bloque un dépôt sain] → `git log -z` rend toujours six
  champs par enregistrement ; un compte faux signale une sortie coupée, que le contrôle ne doit pas
  tenir pour propre.

## Migration Plan

Aucune : pas de donnée, pas d'instance en service touchée. Retour arrière par retrait des commits.
