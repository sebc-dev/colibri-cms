## Context

Voir `proposal.md` — Why pour la motivation. Les constats ci-dessous sont relevés sur `main`
(`ea374d8`). Ceux qui sont dits « rejoués » l'ont été le 2026-12-30 avec le vrai geste `depot`, sur
des dépôts jetables et avec un `PATH` fabriqué ; les réponses de git et de `sh` citées ont été
relevées le même jour (git 2.53.0, GNU tar 1.35, Node 26.13.0, Linux).

**Le message doublé (#463) — confirmé, rejoué.**

- `messageDeCommandeIntrouvable` (`src/platform/instance/plateforme-de-livraison.ts:24-29`) finit par
  « Rien n'a été écrit. ». `arreterSurCommandeAbsente`
  (`src/platform/instance/preparation-du-depot.ts:104-111`) y ajoute « Le dépôt n'a pas été modifié. ».
- L'inventaire a le même doublon, que l'issue ne relève pas : `scripts/livraison.mjs:222` et `:367`
  ajoutent « L'inventaire n'a pas été écrit. ».
- `creerLaBase` et `semerLaPremiereAdresse` passent par un seul appel
  (`plateforme-de-livraison.ts:83`) et n'ajoutent rien : pas de doublon.
- L'issue prévient que les tests de `base`, `semer` et `inventaire` lisent ce texte. À la lecture, ils
  n'en lisent que « introuvable », le nom de la commande et « npm ci » : aucun ne lit « Rien n'a été
  écrit ».

**`tar` absent (#464) — confirmé, rejoué.**

- Trois étapes lancent `sh -c '… git archive … && tar -x …'` : `extraireLaVersion`
  (`preparation-du-depot.ts:267-272`), `composerLeContenu` (`:286-291`), `reprendreLesOctets`
  (`:344-349`). Aucune ne lit l'erreur du script. Sans `tar`, l'outil dit « L'extraction de la version
  « … » a échoué ; le dépôt n'a pas été modifié. ».
- Le lanceur ne dit « introuvable » que du binaire qu'il lance lui-même
  (`scripts/livraison.mjs:478-480`).
- La piste de l'issue (« not found », code 127) est vérifiée, avec deux réserves. Le même script, joué
  sans `tar` dans le `PATH` :

  | `sh` du poste | Issue sans `tar` |
  | --- | --- |
  | dash | code 127, `sh: 1: tar: not found` |
  | bash | code 127, `sh: line 1: tar: command not found` |
  | busybox | code 0 : son `sh` porte son propre `tar`, l'extraction aboutit |

  Le texte change d'un `sh` à l'autre. Le code 127 ne suffit pas non plus : sous dash, un `tar`
  présent mais non exécutable le rend aussi (`sh: 1: tar: Permission denied`). Une version absente
  rend 128.

**La remise en état muette (#468) — confirmé, rejoué.**

- `succes` (`:121-123`) ne garde que le code. `reprendreLeDernierEnregistrement` (`:435-440`) et
  `viderLeDepot` (`:443-447`) rendent un booléen, et `remettreLeDepot` (`:450-458`) attrape
  l'exception sans la lire. L'état « resté modifié » ne porte aucune raison
  (`src/platform/instance/depot-du-client.ts:149-154`).
- `neutraliserPourUnMessage` (`depot-du-client.ts:120-128`) coupe à 64 caractères. L'erreur de git sur
  un index verrouillé est `fatal: Unable to create '<dépôt>/.git/index.lock': File exists.` : 56
  caractères sans le chemin du dépôt. Dès que ce chemin dépasse 8 caractères, la coupe entame la fin
  de la ligne, où se trouve la raison. Suivre la piste de l'issue sans toucher à cette borne donnerait donc un message sans la
  raison, dans le cas même que l'issue cite.

**Le ménage non vérifié (#469) — confirmé, avec une correction.**

- `amorcerLaBrancheDesImages` (`:504-516`) ne lit ni le code de `git worktree remove --force`
  (`:509`), ni celui de `git branch -D media` (`:511`).
- `git branch -D media` répond « not found » (code 1) non seulement quand la création a échoué, comme
  le dit l'issue, mais aussi quand l'ajout ou l'enregistrement échoue : `git worktree add --orphan` ne
  crée pas la référence, seul l'enregistrement la crée. Un code non nul est donc la réponse
  **habituelle** de cette commande.
- La branche ne peut rester que si l'enregistrement a posé la référence puis rendu un échec. Rejoué
  avec un faux `git` qui enregistre pour de vrai puis rend 128, et dont le retrait est refusé : l'arrêt
  promet le rejeu ; le rejeu rend 0, dit « rien à enregistrer » et ne demande d'envoyer que la branche
  principale. La branche des images est tenue pour posée (`chercherLaBrancheDesImages`, `:155-158`).
- Un arbre de travail resté seul, sans branche enregistrée, n'empêche **pas** le rejeu : rejoué,
  celui-ci amorce la branche. Il laisse en revanche une entrée dans le dépôt, et tout arbre de travail
  ouvert ensuite sur `media` est refusé (« 'media' is already used by worktree at … »).
- Un code non nul du retrait de l'arbre ne prouve pas qu'il en reste : quand le dossier temporaire
  refuse la suppression, git rend 255 mais oublie l'arbre.

## Goals / Non-Goals

**Goals :**

- Que chaque refus de la préparation porte sa cause quand le poste ou git l'a donnée.
- Que l'outil ne promette un rejeu qu'après avoir constaté qu'il amorcera la branche des images.
- Garder les tests existants verts sans retouche : aucun texte qu'ils lisent ne change.

**Non-Goals :**

- Le clone en avance sur l'origine (#470) : à rejouer d'abord sur un vrai dépôt, dans son issue.
- Les autres trous de preuve de #471. Ce change prouve sur un vrai dépôt la remise en état qui échoue,
  que #471 cite aussi ; le reste y demeure.
- Le retrait de l'arbre de travail quand l'amorce **réussit** (`:509`, code non lu lui aussi). Rejoué :
  la branche est posée et le message est juste ; seule l'entrée décrite plus haut reste.
- Les autres refus qui citent une erreur de git (`:163`, `:173`, `:229`, `:407`, `:410`, `:487`,
  `:494`, `:496`) : leur texte et leur borne ne changent pas.
- Se passer de `tar` ou de `sh` (voir D2, alternatives écartées).

## Decisions

**D1 — `messageDeCommandeIntrouvable` ne dit plus que la cause ; chaque geste ajoute ce qui n'a pas
été écrit.** La fonction perd « Rien n'a été écrit. ». `lancerSurLeCompte` l'ajoute : les messages de
`base` et `semer` sont identiques au caractère près. La préparation garde `direLEtatDuDepot`,
l'inventaire garde « L'inventaire n'a pas été écrit. ». Le test SC-02d du change 026
(`tests/unit/preparation-du-depot.test.ts:383-384`) compare au début du message par la fonction
elle-même : il reste vrai.

*Alternative écartée — corriger la seule préparation, en y recomposant le message.* Deux textes à
tenir d'accord, et le doublon de l'inventaire reste.

**D2 — Après un code 127 d'un script, l'outil demande directement `tar` au poste.** Les trois scripts
passent par une même aide. Code 127 : elle lance `tar --version` par le lanceur habituel. Si celui-ci
répond « introuvable », l'absence suit le chemin déjà posé par le change 026 (`CommandeIntrouvable`,
D5bis) : même message que pour `git` et `sh`. Dans tous les autres cas, l'étape refuse comme
aujourd'hui, sa raison en plus (D3). Le code 127 ne sert qu'à décider de poser la question ; c'est le
lanceur qui constate l'absence, jamais le texte du `sh`. `git` n'a pas à être demandé : la préparation
l'a déjà lancé directement avant ces étapes. Le chemin qui aboutit ne lance aucune commande de plus.

*Alternative écartée — citer la première ligne de l'erreur du script.* Elle nomme `tar`, mais en
anglais, dans une forme propre à chaque `sh`, et sans dire quoi faire. Elle est gardée pour les autres
échecs (D3).

*Alternative écartée — tenir tout code 127 pour « `tar` introuvable ».* Faux pour un `tar` non
exécutable sous dash.

*Alternative écartée — vérifier `tar` avant de composer.* Refuserait un poste où l'extraction aboutit
(`sh` de busybox) et ajoute une commande à chaque préparation.

*Alternative écartée — lancer `git archive` puis `tar` sans passer par `sh`.* C'est la forme la plus
simple : les scripts n'ont pas de tube, et l'absence de `tar` serait vue sans mécanisme de plus. Mais
elle oblige à réécrire des tests existants (les trois cas « sh … introuvable » de SC-02d et le double
qui reconnaît les scripts, `tests/unit/preparation-du-depot.test.ts:116-143` et `:324-330`). Voir Open
Questions.

**D3 — La raison d'une commande se lit en un seul endroit, avec une borne qui la laisse entière.** Une
fonction pure de `depot-du-client.ts` rend la première ligne de l'erreur, sans caractère de contrôle,
ou rien si la commande n'a rien dit ; une commande introuvable y est dite comme telle.
`neutraliserPourUnMessage` reçoit une longueur facultative : 64 par défaut, donc inchangée pour ses
appels actuels et leurs tests (`tests/unit/depot-du-client.test.ts:170-174`), 300 pour ces raisons. À
300, la raison de l'index verrouillé tient jusqu'à un chemin de dépôt de 244 caractères. Sans raison,
le message n'ouvre pas de parenthèse vide : les refus des trois étapes gardent leur texte exact, que
les tests existants lisent avec une erreur vide.

*Alternative écartée — relever la borne pour tous.* Change des refus existants, dont un porte un
contenu lu dans le dépôt du client (le nom de version), que la borne courte protège à dessein.

**D4 — La remise en état rend la raison de son échec.** `reprendreLeDernierEnregistrement` et
`viderLeDepot` rendent « remis » ou « échoué, avec cette raison » au lieu d'un booléen ; l'exception du
disque y devient une raison. L'état « resté modifié » porte cette raison, facultative, et
`direLEtatDuDepot` l'écrit entre l'état et la commande de secours, qui ne change pas. La remise en état
s'arrête toujours à la première commande qui échoue : c'est sa raison qui est dite.

**D5 — Le ménage se juge sur ce qui reste, pas sur les codes de retour.** Un code nul vaut preuve que
la commande a fait son travail. Un code non nul fait lire l'état :

- après `worktree remove`, `git worktree list --porcelain` : l'arbre est resté si un chemin de la liste
  finit par `<dossier temporaire>/branche-media`. La comparaison porte sur la fin du chemin, git
  pouvant rendre un chemin dont les liens sont résolus ;
- après `branch -D`, `git rev-parse --verify --quiet refs/heads/media` : absente au seul code 1, sans
  « introuvable ». Vérifié : 1 pour une référence absente, 128 quand le dépôt ne peut pas être lu ;
- une lecture qui échoue compte comme un reste : l'outil ne promet que ce qu'il a constaté.

Rien ne reste : le message d'aujourd'hui, au caractère près. Quelque chose reste : un cinquième état du
dépôt, « enregistrement principal posé, ménage à finir ». Sa fin de message dit que le commit principal
est fait, ce qui est resté et pourquoi (D3), puis la commande qui le retire, et que rejouer ensuite la
même commande amorcera la branche. Le retrait de la branche ne peut pas détruire le travail de
l'éditrice : l'amorce n'est jouée que si `media` n'existe ni en local ni sur l'origine (`decider`).

La lecture n'a lieu qu'après un code non nul, pour une raison de preuve aussi : le test SC-04a du change
026 (`tests/unit/preparation-du-depot.test.ts:614`) exige que les deux commandes de ménage soient les
dernières, et son double leur répond 0.

*Alternative écartée — reconnaître « not found » dans l'erreur de git.* Les messages de git peuvent
être traduits selon le poste.

*Alternative écartée — faire aboutir le ménage à tout prix (retirer le dossier à la main, puis
`git worktree prune`, puis réessayer).* Couvre moins de cas qu'il n'y paraît (un disque plein ou un
droit refusé échouera pareil) et laisse entier le besoin de dire ce qui reste.

*Alternative écartée — faire reconnaître au rejeu une branche restée.* Rien ne la distingue, au rejeu,
d'une branche posée par une livraison réussie.

**D6 — La commande donnée ne porte que ce qui reste, et vaut avant comme après le retrait du dossier
temporaire.** Pour l'arbre : `git -C <dépôt> worktree remove --force <arbre>` ; pour la branche :
`git -C <dépôt> branch -D media` ; dans cet ordre, séparées par « ; ». L'ordre est imposé par git, qui
refuse de retirer une branche ouverte dans un arbre. Le « ; » laisse jouer la seconde même si la
première n'a plus rien à faire. Le message est dit avant le retrait du dossier temporaire
(`preparation-du-depot.ts:584-612`) et lu après : vérifié, `worktree remove --force` rend 0 et oublie
l'arbre dans les deux cas, alors que `git worktree prune` ne fait rien tant que le dossier existe. Les
chemins passent par `cheminPourUneCommande`.

**D7 — La preuve est à deux niveaux, comme au change 026.** Dans `workerd`, des réponses fabriquées :
un test par scénario du delta. Au banc `scripts/batir-site-jetable.mjs`, sur de vrais dépôts, ce que
les doubles ne font que supposer :

- `tar` absent : un `PATH` réduit à `git` et `sh`, sur un dépôt vide ;
- remise en état refusée : un faux `git` dont `commit` pose un vrai `index.lock` avant d'échouer, sur
  un dépôt déjà préparé ;
- branche restée : un faux `git` qui enregistre pour de vrai sur la branche des images, rend un échec,
  puis refuse son retrait ; la commande du message est ensuite lancée, et la préparation rejouée.

Ces trois montages ont été joués pour écrire ce design, et provoquent bien les arrêts décrits plus haut.

**Conformité.** Aucun ADR accepté n'est contredit. ADR-0034 et ADR-0035 (valeurs d'instance, Worker
unique dans le compte du client) ne sont pas touchés. ADR-0014 (tests dans `workerd`) motive D7.
Invariant `I1` : aucun import nouveau entre zones. `depot-du-client.ts` reste pur, et le module de la
préparation n'importe toujours aucun module `node:`. Aucune décision structurante : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.platform` (sous-dossier `instance`, trois modules
existants). `scripts/livraison.mjs` n'est pas un élément du modèle.

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Un poste où `tar` est absent et où le script échoue autrement qu'au code 127] → l'étape refuse avec
  la raison du script : `tar` n'est pas dit introuvable, mais le message n'est pas muet.
- [La raison citée vient d'une commande, donc d'un texte non maîtrisé] → caractères de contrôle
  remplacés, une seule ligne, longueur bornée (D3).
- [La raison citée porte un chemin du poste] → le message n'est vu que par la personne qui livre, sur
  son poste ; rien n'est écrit dans le dépôt du client.
- [La première ligne d'une erreur peut être un avertissement, et la raison venir après] → même règle que
  le refus « état du dépôt » du change 026 ; la commande de secours, relancée à la main, dit le reste.
- [Le banc allonge le `pretest`] → trois montages de plus sur des dépôts jetables déjà bâtis ; surcoût
  à mesurer au ticket.

## Migration Plan

Aucune migration : l'outil est lancé depuis un clone du produit, la version suivante porte le
correctif. Aucune instance en service n'est touchée. Retour arrière : revenir à la version précédente
de l'outil.

## Open Questions

Le design prend un parti sur chacune ; l'humain peut le renverser avant le découpage en tickets.

- **Garder `sh` (D2) ou lancer `git archive` et `tar` directement ?** Le design garde `sh`, pour ne
  toucher à aucun test existant. L'autre voie est plus simple à lire et supprime le besoin de `sh`,
  mais demande une retouche humaine des tests du change 026. Les scénarios du delta valent pour les
  deux.
- **Un arbre de travail resté seul doit-il suspendre la promesse du rejeu ?** Rejoué, il ne l'empêche
  pas. Le design le dit quand même et demande de finir le ménage d'abord : une seule règle, et pas
  d'entrée oubliée dans le dépôt du client. L'autre voie garderait la promesse et citerait l'arbre en
  complément ; il faudrait alors retoucher le scénario « Un arbre de travail resté après l'arrêt est
  dit » et le texte de l'exigence.
