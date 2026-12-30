# 03 — La commande d'extraction absente du poste est nommée

**Bloqué par :** 02
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Trois de ses étapes —
extraire la version, reprendre le contenu du dépôt, reprendre les images — lancent la commande `tar`
à l'intérieur d'un script du `sh` du poste. Après ce ticket, un `tar` absent du poste est nommé comme
le sont déjà `git` et `sh`, avec l'invitation à l'installer ; et quand une de ces étapes échoue pour
une autre raison, son refus porte la raison que la commande a donnée (issue #464, FR-098).

**État du code.** Constaté sur `main` le 2026-12-30 : aucune des trois étapes ne lit l'erreur de son
script. Sans `tar`, l'outil dit seulement que l'extraction a échoué. Le lanceur ne sait dire
« introuvable » que de la commande qu'il lance lui-même, ici `sh`. Relevé sur de vrais postes : sans
`tar`, le `sh` rend le code 127 sous dash et bash, avec un texte différent de l'un à l'autre ; sous
dash, un `tar` présent mais non exécutable rend aussi 127 ; le `sh` de busybox porte son propre `tar`
et l'extraction y aboutit. Le ticket 02 a posé la lecture de la raison d'une commande, en un seul
endroit et sans la couper.

**Décision arbitrée par l'humain (2026-12-30).** Le passage par `sh` est gardé. Lancer `git archive`
et `tar` directement aurait demandé de retoucher à la main des tests du change 026.

**Ce que ce ticket livre :**

- Les trois scripts passent par une même aide. Après un code 127, elle demande directement `tar` au
  poste par le lanceur habituel (`tar --version`). Si le lanceur répond « introuvable », l'absence suit
  le chemin des commandes introuvables : même message que pour `git` et `sh`, dépôt non modifié.
- Le code 127 ne sert qu'à décider de poser la question : c'est le lanceur qui constate l'absence,
  jamais le texte du `sh`. Un `tar` présent laisse l'étape refuser comme aujourd'hui.
- Dans tous les autres échecs, le refus de l'étape porte la raison lue sur l'erreur du script. Sans
  raison, il garde son texte actuel au caractère près.
- Le chemin qui aboutit ne lance aucune commande de plus.
- Le banc des vrais dépôts gagne un essai : la préparation jouée sur un dépôt vide avec un `PATH`
  réduit à `git` et `sh`. Le message relevé nomme `tar`.
- `docs/livraison.md` cite `tar` parmi les prérequis du poste.

**Hors périmètre.** Se passer de `tar` ou de `sh`. Vérifier `tar` avant de composer : cela refuserait
un poste où l'extraction aboutit. Reconnaître l'absence dans le texte du `sh`.

## Critères

- [x] Quand la commande `tar` est introuvable sur le poste et que la préparation en a besoin pour extraire la version, reprendre le contenu du dépôt ou reprendre les images, la préparation s'arrête en nommant `tar` et en invitant à l'installer, comme pour toute autre commande introuvable ; le message ne dit pas que l'étape a échoué sans autre explication ; le dépôt n'est pas modifié   (SC-03a)
- [x] Quand l'extraction de la version, la reprise du contenu ou la reprise des images échoue et que la commande en cause a donné sa raison, la préparation s'arrête en nommant l'étape et en portant cette raison ; le message ne dit pas qu'une commande est introuvable ; le dépôt n'est pas modifié   (SC-03b)
