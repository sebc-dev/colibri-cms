# 02 — Une lecture échouée est rapportée sous sa cause

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `src/platform/instance/depot-du-client.ts`, `tests/unit/preparation-du-depot.test.ts`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Avant d'écrire, il lit
l'état du clone du dépôt du client (porte-t-il des modifications non enregistrées ?) et, au premier
remplissage, la liste des images de la source, pour reprendre celles que le contenu de départ
désigne. Après ce ticket, quand l'une de ces deux lectures échoue, la préparation s'arrête en
nommant la lecture qui a échoué, sans modifier le dépôt. Elle ne présente plus une lecture échouée
comme un constat fait sur ce qu'elle n'a pas pu lire (FR-098).

**État du code.** Deux défauts, constatés sur `main` le 2026-12-29 :

- L'état du dépôt est lu par une commande git. Que cette commande échoue ou qu'elle rende des
  chemins modifiés, le refus est le même : « porte des modifications non enregistrées : » suivi des
  chemins. Si la commande a échoué, la liste est vide et le message annonce des modifications qui
  n'ont pas été constatées.
- La liste des images de la source est lue par une commande git dont le code de retour n'est pas
  lu. Si elle échoue, sa sortie est vide. Avec des images désignées, le refus dit « Images de départ
  introuvables », la mauvaise cause. Sans image désignée, la préparation continue comme si la liste
  avait été lue.

Le ticket 01 (préparation jouée étape par étape) a placé ces deux lectures dans des étapes du code
typé, jouables avec un lancement de commandes fabriqué.

**Ce que ce ticket livre :**

- L'état du dépôt : une commande qui échoue devient un refus qui dit que l'état du dépôt n'a pas pu
  être lu, avec la première ligne de l'erreur rendue par git, passée par la neutralisation déjà
  employée pour tout contenu non maîtrisé mis dans un message. Une commande qui aboutit et rend des
  chemins garde le refus actuel, texte inchangé.
- La liste des images de la source : une commande qui échoue devient un refus qui dit que la liste
  n'a pas pu être lue, qu'une image soit désignée ou non. La source est choisie parmi des références
  dont l'existence vient d'être vérifiée : un échec ici est une anomalie, pas un cas attendu.
- Les deux refus finissent comme tous les refus d'avant l'écriture : ils disent que le dépôt n'a
  pas été modifié.

**Hors périmètre.** Les arrêts survenus après le début de l'écriture (ticket 03) et sur la branche
des images (ticket 04). Les autres commandes dont le code de retour n'est pas lu aujourd'hui et que
le change ne vise pas. Le texte des refus existants.

## Critères

- [ ] Quand la lecture de l'état du dépôt du client échoue, la préparation s'arrête en disant que l'état du dépôt n'a pas pu être lu, le message n'annonce pas de modifications non enregistrées, et le dépôt n'est pas modifié   (SC-02a)
- [ ] Quand le contenu de départ désigne des images et que la lecture de la liste des images de la source échoue, la préparation s'arrête en disant que cette liste n'a pas pu être lue, le message ne dit pas que des images sont introuvables, et le dépôt n'est pas modifié   (SC-02b)
- [ ] Quand le contenu de départ ne désigne aucune image et que la lecture de la liste des images de la source échoue, la préparation s'arrête en disant que cette liste n'a pas pu être lue, et le dépôt n'est pas modifié   (SC-02c)
