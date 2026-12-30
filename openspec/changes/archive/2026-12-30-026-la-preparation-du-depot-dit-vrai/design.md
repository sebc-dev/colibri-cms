## Context

Voir `proposal.md` — Why pour la motivation. État du code de `main` (`42907b3`), relevé avant le
ticket 01. **Depuis sa fusion (`c19cbc4`, PR #460), la suite des étapes vit dans
`src/platform/instance/preparation-du-depot.ts`, à comportement égal** : les constats ci-dessous
restent vrais, les numéros de ligne de `scripts/livraison.mjs` ne le sont plus. La relecture de
cette PR a ajouté deux constats, portés au change le 2026-12-29 :

- **Copie des images.** À l'amorce de la branche des images, la copie des images vers l'arbre de la
  branche n'est entourée d'aucune protection : une erreur y est levée sans message, alors que
  l'enregistrement principal est posé.
- **Commande introuvable.** Le lanceur de commandes rend `introuvable: true` quand le binaire manque
  (`sortieDUnEchecDeLancement`). La préparation ne lit jamais ce champ : un `git` absent fait
  échouer la première commande, et le refus dit « La version … est introuvable dans le produit ».
  Les gestes `base`, `semer` et `inventaire` le lisent, et emploient
  `messageDeCommandeIntrouvable`.

Constats d'origine :

- `preparerLeDepot` (`scripts/livraison.mjs:279-511`) enchaîne sept étapes numérotées dans une seule
  fonction : fichier d'instance, version et dépôt, tête de l'origine, version en place, extraction,
  contenu et images, écriture, branche des images. Elle reçoit `executer` (lancement d'une commande)
  en paramètre, mais appelle directement `node:fs` (`existsSync`, `mkdtempSync`, `readdirSync`,
  `rmSync`, `cpSync`, `writeFileSync`, `lireSync`).
- L'en-tête du fichier annonce une « enveloppe mince » dont « la logique décidable vit sous
  `src/platform/instance/` ». C'est vrai des gestes `base` et `semer`
  (`src/platform/instance/plateforme-de-livraison.ts` : `creerLaBase(depot, lire, executer)`), pas
  du geste `depot` : seuls ses jugements élémentaires (`decider`, `choisirLesImages`,
  `jugerLaTeteDeLOrigine`, `lireLeNomDeVersion`) sont dans `depot-du-client.ts`. L'enchaînement, les
  arrêts et leurs messages sont dans l'outil.
- L'analyse à types du projet (`npm run analyse`) ne lit que les `.ts` : `scripts/*.mjs` lui
  échappe. Une analyse statique externe y relève une complexité cognitive de 98 pour un plafond de 15.
- Les tests tournent dans `workerd` (ADR-0014) et ne peuvent lancer aucune commande. Le geste `depot`
  n'est donc joué que par le banc `scripts/batir-site-jetable.mjs`, par Node, avant les tests, comme
  programme séparé ; `tests/static/depot-du-client-statique.test.ts` juge la consigne
  `resultat.json`. Le banc prouve les refus qu'un vrai dépôt sait provoquer (version antérieure,
  clone en retard, fichier d'instance refusé). Il ne prouve aucun arrêt qui demande qu'une commande
  git échoue : la mesure de couverture compte `preparerLeDepot` à zéro appel en processus.
- Les trois défauts, aux lignes de `main` :
  - **Écriture (475-484).** `rmSync` de chaque entrée du dépôt hors `.git`, `cpSync` de l'arbre
    préparé, `git add --all`, `git commit`. Un échec de `add` ou de `commit` rend
    « git add a échoué dans … » ou « git commit a échoué dans … » et laisse le dépôt réécrit. Une
    exception de `rmSync` ou `cpSync` n'est pas attrapée.
  - **Liste des images (446).** Le code de retour de `git ls-tree` n'est pas lu. Sortie vide : avec
    des images désignées, le refus dit « Images de départ introuvables » ; sans image désignée, la
    préparation continue.
  - **État du dépôt (318-321).** `etat.code !== 0` et `etat.stdout.trim() !== ''` mènent au même
    message, « porte des modifications non enregistrées : » suivi des chemins — aucun si la commande
    a échoué.
- Sur la branche des images (489-505), l'échec de l'ajout dit déjà « Le commit principal est fait ;
  rejouer la même commande amorcera la branche des images ». L'échec de la création et celui de
  l'enregistrement ne le disent pas.
- Avant d'écrire, la préparation a vérifié que le dépôt ne porte aucune modification
  (`git status --porcelain --ignored=no` vide). L'état d'avant l'écriture est donc exactement celui
  du dernier enregistrement, ou un dépôt sans fichier s'il n'en a aucun.

## Goals / Non-Goals

**Goals :**

- Qu'aucun arrêt de la préparation ne laisse le dépôt du client dans un état que son message tait.
- Que l'enchaînement de la préparation soit du code typé, analysé, et jouable dans `workerd` avec
  des réponses fabriquées.
- Que chaque étape tienne sous le plafond de complexité que le projet s'impose pour ses `.ts`.
- Ne rien changer à ce que la préparation produit quand elle aboutit : mêmes fichiers, mêmes
  enregistrements, mêmes messages de réussite.

**Non-Goals :**

- Changer le texte d'un refus existant qui dit déjà vrai. Les tests du banc qui lisent ces messages
  restent tels quels.
- Reprendre les gestes `controler`, `inventaire` et `principal`, eux aussi signalés complexes.
- Préserver les fichiers ignorés par git dans le clone du client : l'écriture les retire déjà.
- Étendre l'analyse à types aux `scripts/*.mjs`.
- Rendre l'écriture atomique (écrire à côté puis basculer) : voir D1, alternative écartée.

## Decisions

**D1 — Après le début de l'écriture, un arrêt remet le dépôt dans son état d'avant ; à défaut, il
le dit.** Le dépôt étant vérifié sans modification juste avant, l'état d'avant se retrouve sans rien
mémoriser : sur un dépôt déjà préparé, `git reset --hard HEAD` puis `git clean -fd` ; sur un dépôt
sans enregistrement, retrait de chaque entrée hors `.git` et index vidé. Aucune de ces commandes ne
vise les fichiers ignorés par git. La commande de secours affichée pour un dépôt sans enregistrement
fait exception : `git read-tree --empty` puis `git clean -ffdx`. Le `-x` y est voulu, l'écriture
ayant déjà retiré chaque entrée du dépôt, fichiers ignorés compris. La remise en état est une
étape nommée, appelée par tout arrêt situé entre la première suppression et l'enregistrement
réussi, exceptions de la copie comprises. Elle rend un verdict : « remis » ou « resté modifié ». Le
message de l'arrêt se compose de la cause puis de ce verdict ; « resté modifié » ajoute la commande
de remise en état, écrite pour le dépôt en cause.

*Alternative écartée — dire seulement la vérité, sans remettre.* Moins de code et aucune commande
destructrice de plus, mais la personne qui livre reste avec un dépôt de client à réparer à la main,
et la promesse « le dépôt n'est pas modifié » des exigences existantes devient fausse pour ces
arrêts. La remise en état ne détruit rien que l'écriture n'ait déjà détruit.

*Alternative écartée — écriture atomique (composer l'arbre à côté, puis `git read-tree` ou un
enregistrement posé sans passer par le répertoire de travail).* Supprimerait la fenêtre, mais
change la façon dont l'enregistrement est produit, donc ce que les tests du banc constatent
(identité, fichiers, rejeu « rien à enregistrer »). Trop large pour un correctif.

**D2 — L'enchaînement devient un module typé sous `src/platform/instance/`, l'outil garde les
accès.** Un module `preparation-du-depot.ts` exporte la préparation et ses étapes. Il reçoit un
objet d'accès : `executer` (type `Executeur` existant) et un petit jeu d'accès aux fichiers
(lire un texte, écrire un texte, lister un dossier, tester l'existence, créer un dossier temporaire,
copier, retirer). `scripts/livraison.mjs` fournit les accès réels (`node:fs`, `lancerCommande`) et
réduit `preparerLeDepot` à cet appel, en gardant sa signature exportée — la recette et le banc
l'appellent. C'est le patron déjà suivi par `creerLaBase` et `semerLaPremiereAdresse`.

*Alternative écartée — découper en fonctions dans le `.mjs`.* Règle la longueur, pas le reste :
toujours hors analyse à types, toujours sans types, et les appels directs à `node:fs` restent
impossibles à doubler.

**D3 — Chaque étape rend « continuer avec ces faits » ou « arrêter avec ce message ».** Les étapes
suivent les numéros d'aujourd'hui (instance, version et dépôt, origine, version en place, arbre,
images, écriture, branche des images). Aucune ne lit une variable d'une autre : ce qu'une étape
apprend passe par sa valeur de retour. Le dossier temporaire est créé et retiré par l'enchaînement,
dans un `finally`, comme aujourd'hui.

**D4 — Les messages d'arrêt se composent en un seul endroit, à partir de la cause et de l'état du
dépôt.** Quatre états : non modifié, remis dans son état d'avant, resté modifié, enregistrement
principal posé sans la branche des images. Une fonction pure de `depot-du-client.ts` rend la fin du
message pour chaque état. Les refus existants, qui finissent par « le dépôt n'a pas été modifié »,
gardent leur texte à l'identique : leur cause est passée telle quelle, leur fin est celle de l'état
« non modifié ». La copie des images vers leur branche est attrapée comme les trois autres arrêts de
l'amorce (création, ajout, enregistrement) : même état du dépôt, même fin de message, et le même
ménage — arbre de travail de l'amorce retiré, aucune branche des images à moitié créée.

**D5 — Deux lectures deviennent des refus nommés.** L'état du dépôt : code de retour non nul →
« l'état du dépôt n'a pas pu être lu », avec la première ligne de l'erreur de git passée par
`neutraliserPourUnMessage` ; code nul et sortie non vide → le refus actuel avec ses chemins. La
liste des images de la source : code de retour non nul → refus nommé, qu'une image soit désignée ou
non ; la source étant choisie parmi des références dont l'existence vient d'être vérifiée, un échec
ici est une vraie anomalie, pas un cas attendu.

**D5bis — Une commande introuvable est nommée.** Les aides qui lancent une commande de la
préparation lisent `introuvable` sur ce que le lanceur rend. Vrai : l'étape s'arrête avec
`messageDeCommandeIntrouvable(commande)`, déjà employé par `base`, `semer` et `inventaire`, suivi de
l'état du dépôt. Le jugement « la commande a échoué » ne vient qu'ensuite. Le cas visé est celui
d'avant l'écriture — un `git` absent fait échouer la toute première commande ; une commande qui
manquerait une fois l'écriture commencée passe par la remise en état de D1.

**D6 — La preuve est à deux niveaux.** Dans `workerd`, des tests unitaires jouent l'enchaînement
avec un `executer` fabriqué qui échoue à la commande voulue et des accès aux fichiers en mémoire :
un test par scénario du delta. Au banc, un faux `git` en tête du `PATH` — le procédé des changes
022 et 023 — fait échouer `add` sur un vrai dépôt déjà préparé puis sur un dépôt vide, et la
consigne relève l'état du dépôt avant et après : c'est la seule preuve que `git reset --hard` et
`git clean -fd` remettent vraiment ce qu'un double ne fait que supposer.

**Conformité.** Aucun ADR accepté n'est contredit. ADR-0034 et ADR-0035 (valeurs d'instance,
Worker unique dans le compte du client) ne sont pas touchés. ADR-0014 (tests dans `workerd`) motive
D6. Invariant `I1` : le nouveau module est dans `src/platform`, il importe `depot-du-client.ts` et
`fichier-d-instance.ts` de la même zone et les types de `plateforme-de-livraison.ts` ; aucune arête
nouvelle entre zones. Le module n'importe aucun module `node:` : il est chargé dans `workerd` par
les tests, où `node:os` n'existe pas. Aucune décision structurante nouvelle : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.platform` (sous-dossier `instance` : un module
ajouté, un complété). L'outil `scripts/livraison.mjs` n'est pas un élément du modèle ; il y figure
comme trace de la relation `integrateur -> github` (`docs/architecture/context.c4:64-65`), dont le
commentaire de trace nomme `depot-du-client.ts` et gagnera le nom du nouveau module.

**Relations ajoutées / retirées :** aucune.

## Risks / Trade-offs

- [La remise en état lance `git reset --hard` et `git clean -fd` dans le dépôt d'un client] → elle
  n'est appelée qu'après la vérification « aucune modification » et la première suppression ; elle
  ne peut donc retirer que ce que la préparation vient d'écrire. Les commandes que l'outil lance
  appellent `clean` sans `-x` : les fichiers ignorés ne sont pas visés. Seule la commande de secours
  d'un dépôt sans enregistrement porte `-x` (`clean -ffdx`), parce qu'un tel dépôt doit revenir vide
  et que l'écriture a déjà retiré ses fichiers ignorés.
- [Le déplacement du code change un comportement sans que personne le voie] → les tests du banc
  existants (premier remplissage, rejeu, refus, identité neutre, clé non confiée) restent inchangés
  et doivent rester verts à chaque ticket ; le déplacement est fait avant les corrections, à
  comportement égal.
- [Les accès aux fichiers en mémoire des tests divergent de `node:fs`] → le jeu d'accès est petit et
  chaque arrêt lié à l'écriture est rejoué au banc sur un vrai dépôt (D6).
- [Le faux `git` du banc allonge le `pretest`] → deux préparations de plus sur des dépôts jetables
  déjà bâtis ; le surcoût est à mesurer au ticket.
- [Un message de refus existant change par mégarde] → D4 garde les textes ; les tests du banc qui
  les lisent le détectent.

## Migration Plan

Aucune migration : l'outil est lancé depuis un clone du produit, la version suivante porte le
correctif. Aucune instance en service n'est touchée. Retour arrière : revenir à la version
précédente de l'outil.
