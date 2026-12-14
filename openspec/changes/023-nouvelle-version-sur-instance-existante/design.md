## Context

Motivation : voir `proposal.md`, section Why. État courant, constaté dans le code le 2026-12-13 :

- **Le geste `depot` sait déjà presque tout faire.** Sur un dépôt qui porte un enregistrement,
  `decider` (`src/platform/instance/depot-du-client.ts`) rend `contenu: 'garder'` : l'arbre de la
  version est extrait à l'écart, `content/` y est remplacé par celui du dépôt, puis le clone est
  vidé et reçoit l'arbre composé. Rejoué avec une autre étiquette, il fait donc déjà une montée de
  version. Le design du change 020 le dit et renvoie le sujet ici.
- **Trois manques.** `--instance` est obligatoire et écrase le fichier du dépôt. Rien n'interdit de
  désigner une étiquette plus ancienne. Rien ne vérifie que le clone est à jour : le contenu gardé
  est celui de `HEAD`, donc un clone en retard recomposerait un arbre sans les dernières
  publications (l'envoi serait refusé par la forge, sans perte, mais tard et sans explication).
- **La mise en ligne est déjà la bonne.** `npm run build` puis `npm run mise-en-ligne`
  (`wrangler d1 migrations apply DB --remote && wrangler deploy`) s'exécutent dans le compte du
  client à chaque changement de `main` (ADR-0035). Un envoi de l'intégrateur la déclenche comme une
  publication. Aucun poste n'a besoin d'atteindre la base.
- **La règle des mises à niveau n'est pas écrite.** L'ADR-0035 note qu'entre la mise à niveau et le
  déploiement la version en ligne tourne sur une base déjà mise à niveau, qu'une mise à niveau
  interrompue laisse un niveau intermédiaire, et renvoie la règle à cette story.
- **Faits utiles.** `migrations/` porte 17 fichiers, tous présents à `v0.1.1` ; un seul renomme une
  table (`0009_medias.sql`). Aucune mise à niveau n'a été ajoutée depuis `v0.1.1`. L'instance témoin
  (`lafamilletartempion.fr`) a été livrée depuis `v0.1.1` ; l'intégrateur n'y a plus aucun accès.
  Les tests appliquent une mise à niveau en important le fichier SQL en texte (`docs/test.md`).

Contraintes : ADR-0035 (Worker unique, commande de mise en ligne), ADR-0034 et invariants I8, I19
(valeurs d'instance dans `instance.json` seul), ADR-0021 et I9 (écriture additive sur la forge,
jamais `.github/`), ADR-0037 et I20 (mises à niveau qui ne font qu'ajouter), ADR-0014 (tests dans `workerd`), I17 (contraintes de la base toujours vérifiées).

## Goals / Non-Goals

**Goals :**
- Porter une instance en service à une version plus récente par un geste existant, étendu, sans
  commande nouvelle et sans fichier propre au client.
- Rendre impossible, par l'outil, un retour en arrière ou un passage sur un clone en retard.
- Écrire la règle des mises à niveau de la base, la faire tenir par un contrôle, la prouver par un
  jeu figé.
- Borner l'accès de l'intégrateur au seul dépôt du client pendant le passage.
- Produire la preuve de SC-008 sur l'instance témoin.

**Non-Goals :**
- Revenir à une version antérieure. Avec des mises à niveau qui ne font qu'ajouter, un retour par
  un nouvel enregistrement reste possible à la main ; il n'est ni outillé ni éprouvé ici.
- Un passage sans l'intégrateur, par le client ou un tiers : c'est la passation (SC-014).
- Montrer la version dans l'administration.
- Retirer un jour une table ou une colonne devenue inutile : hors de la règle, à rouvrir par un ADR.

## Decisions

### D1 — Pas de commande nouvelle : `depot` rejoué avec une autre étiquette

Le passage est `node scripts/livraison.mjs depot <dépôt> --version <étiquette>` sur un clone à jour
du dépôt du client. La décision de remplissage ne change pas : contenu gardé, branche `media`
laissée. Le message de l'enregistrement existe déjà (« livraison : ColibriCMS <version>, contenu du
site gardé »).

*Écarté* : un geste `mettre-a-jour` distinct. Il dupliquerait la composition de l'arbre, et deux
chemins écriraient le dépôt du client, à tenir identiques.

### D2 — `--instance` facultatif sur un dépôt déjà préparé

Sans `--instance`, sur un dépôt qui porte un enregistrement, le texte est lu dans `HEAD:instance.json`
du clone, validé par `lireLeFichierDInstance` comme aujourd'hui, puis réécrit tel quel dans l'arbre
composé. Sur un dépôt vide, l'absence de `--instance` reste un refus. Avec `--instance`, le
comportement actuel est gardé (le fichier désigné remplace celui du dépôt) : c'est la voie pour
changer une valeur d'instance, rare, et elle existe déjà.

La validation est celle du code que joue l'outil. La procédure dit donc de jouer l'outil depuis un
clone du produit positionné sur l'étiquette désignée (voir Risques).

### D3 — La version est inscrite dans un fichier `VERSION` à la racine du dépôt du client

`depot` écrit `VERSION` (une ligne : le nom de l'étiquette) dans l'arbre composé, à chaque passage.
Ce fichier n'existe pas dans le produit : il est écrit comme `instance.json`. Ce n'est pas une valeur
d'instance au sens d'I8 (elle ne distingue pas deux clients portés à la même version).

*Écarté* : lire la version dans le message du dernier enregistrement « livraison : … ». Les
publications de l'éditrice s'intercalent dans l'historique, et un message n'est pas un contrat.
*Écarté* : un champ dans `instance.json` : I8 et I19 en font le porteur des seules valeurs d'instance.

### D4 — L'ordre des versions est l'ascendance dans le clone du produit

La version en place (lue dans `HEAD:VERSION` du clone du client) doit être une ascendante de la
version désignée : `git -C <produit> merge-base --is-ancestor <en place> <désignée>`. Égale :
comportement actuel (« déjà préparé … rien à enregistrer »). Non ascendante, ou étiquette inconnue
du clone du produit : refus qui nomme les deux versions, dépôt intact. Sauter une version est admis :
D6 le rend sûr.

`VERSION` absent sur un dépôt déjà préparé (cas de l'instance témoin, livrée par `v0.1.1`) : le
passage est accepté et l'outil dit que la version en place n'était pas connue.

*Écarté* : comparer des numéros. Les étiquettes n'ont pas de format imposé (`v0.1`, `v0.1.1`), et
l'ascendance dit exactement ce qu'on veut savoir : la nouvelle version contient-elle l'ancienne.

### D5 — Clone à jour exigé, jamais d'envoi imposé

Sur un dépôt déjà préparé qui a une origine, `depot` interroge l'origine
(`git ls-remote --heads origin main`) et refuse si l'enregistrement rendu n'est pas `HEAD`. Une
origine injoignable est un refus, pas un passe-droit (même règle que pour la branche des images
aujourd'hui). Sans origine (dépôts d'essai locaux), le contrôle ne s'applique pas.

L'outil ne pousse toujours pas : l'envoi reste `git push origin HEAD:main`, sans `--force`. Si
l'éditrice publie entre `depot` et l'envoi, la forge refuse l'envoi ; la procédure dit de reprendre
le dépôt (`git reset --hard origin/main` sur le clone de travail, qui ne porte rien d'autre) puis de
rejouer `depot`. La publication de l'éditrice n'est jamais écrasée.

### D6 — Les mises à niveau ne font qu'ajouter — ADR-0037

Décision structurante, figée par l'ADR-0037, qui complète l'ADR-0035 et crée l'invariant `I20` :

- une mise à niveau postérieure à `0017` n'emploie ni `DROP TABLE`, ni `DROP COLUMN`, ni `RENAME`,
  ni `DELETE FROM` ;
- une colonne ajoutée est facultative ou porte une valeur par défaut ;
- le code d'une version lit ce que la version précédente a écrit, dans la base comme dans le dépôt :
  une clé absente vaut sa valeur par défaut.

Pourquoi : la fenêtre entre la mise à niveau et le déploiement, le niveau intermédiaire après un
échec, et le saut de version (D4) sont tous couverts par la même propriété — toute base à un niveau
quelconque reste lisible et inscriptible par toute version plus ancienne encore en ligne. Une base
D1 unique à une poignée de tables ne souffre pas d'une colonne morte.

*Écarté* : « étendre puis contracter » en deux versions. Sûr seulement si aucune instance ne saute
de version ; cela obligerait l'outil à imposer un passage par chaque version.
*Écarté* : la règle tenue par la seule review. FR-106 est une promesse commerciale ; un contrôle
statique coûte un test.

Le contrôle est un test statique sur `migrations/` (lecture en texte, comme les tests le font déjà),
logique pure sous `src/core/` ou `src/platform/` selon ce que la décomposition retient, avec un
seuil en constante (le dernier numéro de la première version livrée : `0017`). Il devient un
invariant de `docs/architecture.md`, opposable par l'ADR.

### D7 — Un jeu figé par version livrée

`tests/fixtures/versions/<étiquette>/` porte, pour chaque version livrée à un client :

- `niveau.json` : la liste des mises à niveau que la version portait ;
- `base.sql` : des insertions représentatives à ce niveau (brouillons des trois objets publiables,
  état publié, images, demandes avec et sans suite, demande retirée, adresse autorisée, code de
  secours haché, numéros d'options) ;
- `content/` : un contenu de dépôt tel que la publication de cette version l'écrit.

Le test applique les mises à niveau de `niveau.json`, joue `base.sql`, applique les mises à niveau
restantes, puis lit par les modules du produit (les magasins de `src/platform/`) et compare à des
valeurs attendues écrites dans le test. Le contenu de dépôt est lu par les lecteurs du produit.

Premier jeu : `v0.1.1`. Aujourd'hui aucune mise à niveau ne suit `0017` : le test prouve d'abord que
le jeu se relit, et il devient mordant à la première mise à niveau ajoutée. Un jeu figé ne se
modifie plus ; chaque version livrée en ajoute un.

*Écarté* : rejouer l'ancienne version du code dans les tests (un second Worker bâti depuis
l'étiquette). Coût de montage élevé dans `workerd`, pour une propriété que D6 donne par construction.

### D8 — L'accès de l'intégrateur : collaborateur du dépôt, rien d'autre

Le client invite l'intégrateur comme collaborateur du dépôt, le temps du passage. Aucun accès au
compte Cloudflare : la base est mise à niveau par la construction. Le résultat se constate par le
site public et, côté forge, par l'état que l'application de Cloudflare inscrit sur l'enregistrement
(à constater à l'épreuve ; à défaut, le client lit le journal de construction dans sa session).
`controler --proscrire …` est rejoué avant l'envoi : la nouvelle version ne doit introduire aucun
identifiant de l'intégrateur.

### D9 — L'épreuve SC-008 sur l'instance témoin

Une étiquette nouvelle (`v0.2` ou la suivante) est posée sur `main` une fois les tickets de code
fusionnés. L'épreuve : relevé avant (pages publiques, un brouillon par objet publiable, demandes et
suites), invitation, `depot`, `controler`, envoi, constat de la construction, relevé après,
publication de l'éditrice, retrait de l'accès. Cas ajoutés à `docs/cahier-de-test.md`, sortie
conservée sous `~/projets/colibri-temoin/preuves/`. Les gestes dans les comptes du témoin passent
par l'utilisateur (session `test1@…`), la recette est jouée par Claude.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.platform` (`src/platform/instance/`),
`colibri-cms.d1` (règle sur `migrations/`), `integrateur`, `github`.

**Relations ajoutées / retirées :** aucune. La relation `integrateur -> github` (« prépare le dépôt
du client, en collaborateur retiré à la livraison ») voit sa description complétée par le passage à
une nouvelle version ; le `.c4` est édité par le ticket qui étend `depot`, puis validé par
`likec4 validate --no-layout --json --project colibri-cms docs/architecture`. Aucune relation vers
`colibri-cms.d1` n'est ajoutée : l'intégrateur n'atteint pas la base pendant un passage.

## Risks / Trade-offs

- [L'outil est joué depuis un arbre de travail qui n'est pas l'étiquette désignée : le fichier
  d'instance est validé par un autre code que celui de la version posée] → la procédure dit de se
  placer sur l'étiquette ; si la version refuse le fichier, la construction échoue chez le client et
  rien n'est déployé (ADR-0035) : pas de perte, un passage à rejouer.
- [Le contenu gardé ne se construit pas sous la nouvelle version] → même filet : construction en
  échec, ancienne version en ligne. D6 (troisième point) et D7 (`content/`) le préviennent.
- [Le jeu figé ne mord pas tant qu'aucune mise à niveau ne suit `0017`] → assumé ; le contrôle
  statique de D6, lui, mord dès la première mise à niveau écrite. Les deux sont éprouvés par des cas
  fautifs dans leurs tests.
- [Un jeu figé oublie une table ajoutée plus tard] → le test compare la liste des tables de la base
  mise à niveau à celle que les jeux garnissent, et échoue sur une table de contenu non garnie.
- [L'épreuve réelle ne porte aucune mise à niveau de la base] → dit dans la sortie de l'épreuve ; le
  chemin « mise à niveau puis déploiement » a été constaté sur la recette le 2026-11-18 (ADR-0035).
- [Une construction de publication et celle du passage se croisent] → les constructions sont mises
  en file une à une (ADR-0035) ; la plus récente gagne, et elle porte les deux.
- [L'accès de collaborateur est oublié après le passage] → dernier geste de la procédure, et cas de
  l'épreuve.

## Migration Plan

1. ADR-0037 et invariant `I20` : écrits le 2026-12-14, avant la décomposition en tickets.
2. Tickets de code et de tests (outil, contrôle des mises à niveau, jeu figé `v0.1.1`), puis
   procédure et cahier de recette.
3. Étiqueter, jouer l'épreuve sur l'instance témoin, conserver la sortie.

Retour arrière du change : il n'ajoute aucune mise à niveau et ne touche pas au Worker ; revenir sur
l'outil est un simple retrait de code. Le fichier `VERSION` déjà posé dans un dépôt de client est
inoffensif pour une version qui l'ignore.

## Open Questions

- L'application GitHub de Cloudflare inscrit-elle un état lisible par un collaborateur sur
  l'enregistrement construit ? À constater à l'épreuve (D8) ; ne change ni les specs ni le découpage,
  seulement une ligne de la procédure.
