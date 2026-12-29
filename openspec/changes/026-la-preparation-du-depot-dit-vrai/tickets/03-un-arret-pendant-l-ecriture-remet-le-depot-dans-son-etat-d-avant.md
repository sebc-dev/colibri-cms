# 03 — Un arrêt pendant l'écriture remet le dépôt dans son état d'avant

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `src/platform/instance/depot-du-client.ts`, `scripts/livraison.mjs`, `scripts/batir-site-jetable.mjs`, `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Une fois tout composé et
vérifié à l'écart, il écrit dans le clone du dépôt du client : il retire chaque entrée du dépôt,
recopie les fichiers préparés, puis les enregistre. Après ce ticket, si la copie ou l'enregistrement
échoue une fois l'écriture commencée, la préparation remet le dépôt dans l'état où il était — mêmes
fichiers suivis, même dernier enregistrement, aucune modification en attente — et le dit. Si cette
remise en état échoue à son tour, elle dit que le dépôt est resté modifié et donne la commande qui
le remet. Elle ne dit plus jamais d'un dépôt réécrit qu'il n'a pas été modifié, et ne le laisse plus
dans un état que son message tait (FR-098, FR-106).

**État du code.** Constaté sur `main` le 2026-12-29 : si l'ajout des fichiers ou l'enregistrement
échoue, le message dit seulement « git add a échoué » ou « git commit a échoué », et le dépôt reste
vidé puis recopié. Une erreur levée par le retrait ou la copie des fichiers n'est attrapée par
rien. Tous les refus qui précèdent l'écriture promettent pourtant que « le dépôt n'a pas été
modifié ». Juste avant d'écrire, la préparation a vérifié que le dépôt ne porte aucune modification
en attente : l'état d'avant est donc exactement celui du dernier enregistrement, ou un dépôt sans
fichier s'il n'en a aucun. Le ticket 01 (préparation jouée étape par étape) a fait de l'écriture une
étape du code typé, jouable avec des réponses fabriquées.

**Décision arbitrée par l'humain (2026-12-29).** La remise en état est automatique. Elle lance
dans le dépôt du client `git reset --hard HEAD` puis `git clean -fd` sur un dépôt déjà préparé ; sur
un dépôt sans enregistrement, elle retire chaque entrée hors `.git` et vide l'index. `clean` est
lancé sans `-x` : les fichiers ignorés ne sont pas visés. L'autre voie — dire la vérité sans rien
remettre — a été écartée : elle laisse à la personne qui livre un dépôt de client à réparer à la
main.

**Ce que ce ticket livre :**

- La remise en état est une étape nommée, appelée par tout arrêt situé entre le premier retrait et
  l'enregistrement réussi, erreurs de la copie comprises. Elle n'est jamais appelée avant le premier
  retrait. Elle rend un verdict : remis, ou resté modifié.
- Le message d'un tel arrêt se compose de la cause — l'étape qui a échoué, avec l'erreur rendue —
  puis de l'état du dépôt. « Remis » le dit. « Resté modifié » le dit et ajoute la commande de
  remise en état, écrite pour le dépôt en cause.
- La fin de message de chaque état du dépôt (non modifié, remis dans son état d'avant, resté
  modifié) est rendue par une fonction pure. Les refus existants gardent leur texte à l'identique.
- Le banc des vrais dépôts gagne deux essais : un faux `git`, placé en tête du `PATH` comme pour
  les relevés de la clé d'accès, fait échouer l'ajout des fichiers sur un dépôt déjà préparé, puis
  sur un dépôt vide, et passe la main au vrai `git` pour tout le reste. La consigne relève l'état
  du dépôt avant et après. C'est la seule preuve que les commandes de remise en état remettent
  vraiment ce que les réponses fabriquées ne font que supposer.
- `docs/livraison.md` dit ce que fait la préparation quand elle s'arrête après avoir commencé
  d'écrire.

**Hors périmètre.** Les fichiers ignorés par git dans le clone du client : l'écriture les retire
déjà aujourd'hui, la remise en état ne les rend pas. Une écriture atomique, qui supprimerait la
fenêtre : écartée par le design. Les arrêts sur la branche des images (ticket 04). Les lectures
échouées d'avant l'écriture (ticket 02).

## Critères

- [ ] Rejouée sur un dépôt déjà préparé, quand l'enregistrement des fichiers écrits échoue, la préparation s'arrête en nommant l'étape qui a échoué ; le dépôt porte les mêmes fichiers suivis et le même dernier enregistrement qu'avant, sans modification en attente ; le message dit que le dépôt a été remis dans son état d'avant   (SC-03a)
- [ ] Lancée sur un dépôt vide, quand l'enregistrement des fichiers écrits échoue, le dépôt ne porte aucun fichier ni aucun enregistrement, et le message dit que le dépôt a été remis dans son état d'avant   (SC-03b)
- [ ] Quand la copie des fichiers préparés dans le dépôt échoue après avoir commencé, la préparation s'arrête en le disant, sans laisser d'erreur non expliquée, et le dépôt est remis dans son état d'avant   (SC-03c)
- [ ] Quand l'enregistrement des fichiers écrits échoue puis que la remise en état échoue à son tour, le message dit que le dépôt est resté modifié, donne la commande qui le remet dans son état d'avant, et ne dit pas que le dépôt n'a pas été modifié   (SC-03d)
