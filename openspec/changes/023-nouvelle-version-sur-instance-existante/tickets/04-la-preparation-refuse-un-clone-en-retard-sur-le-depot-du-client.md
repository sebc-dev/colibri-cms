# 04 — La préparation refuse un clone en retard sur le dépôt du client

**Bloqué par :** 03
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

Sur une instance en service, l'éditrice publie : chaque publication ajoute un enregistrement au
dépôt du client. La préparation garde le contenu que porte le clone local. Si ce clone est en
retard, elle recompose un arbre sans les dernières publications. La forge refuserait l'envoi, donc
rien ne serait perdu, mais l'intégrateur ne l'apprendrait qu'au dernier geste, sans explication
(FR-106).

Après ce ticket, la préparation refuse d'emblée un clone qui n'est pas à jour, et il est prouvé
qu'une publication reçue entre-temps n'est jamais écrasée.

**Ce que ce ticket livre :**

- Sur un dépôt déjà préparé qui a une origine, la préparation interroge l'origine et compare
  l'enregistrement de tête de la branche principale à celui du clone. S'ils diffèrent, elle
  s'arrête en disant que le clone n'est pas à jour.
- Une origine qui ne peut pas être interrogée est un refus, qui le dit : le clone n'est jamais
  tenu pour à jour faute de réponse.
- Un dépôt sans origine (dépôt d'essai local) n'est pas concerné, et un dépôt vide non plus.
- Tout refus intervient avant la première écriture : le dépôt n'est pas modifié.
- Le banc prouve le filet de dernier recours : après une préparation rejouée, une publication
  arrive sur le dépôt du client ; l'envoi ordinaire est refusé par ce dépôt, et la publication y
  figure toujours.

**État du code.** La préparation interroge déjà l'origine pour savoir si la branche des images
existe, et refuse quand la réponse n'est ni « oui » ni « non ». Elle ne pousse rien : l'envoi est
un geste séparé de la procédure, sans forçage. Le banc porte des dépôts déjà préparés et un
produit d'essai à deux étiquettes (tickets 01 à 03) ; il sait créer une origine locale.

**Décisions à respecter.**
- L'outil ne pousse toujours pas, et rien dans l'outil n'impose un envoi.
- L'interrogation de l'origine ne reçoit pas la clé d'accès de la personne qui livre : le relevé
  de ce que reçoit chaque commande, posé par le change 022, couvre cette commande nouvelle.
- Une origine injoignable se simule par une adresse de dépôt locale inexistante, pas par un double.
- L'écriture sur la forge reste additive (ADR-0021).

**Hors périmètre.** Reprendre le dépôt à la place de l'intégrateur : la procédure le dit (ticket
07). Tout envoi fait par l'outil.

**Références.** `design.md` (D5) et `security-review.md` (menaces 3 et 5) du change, ADR-0021,
ADR-0023.

## Critères

- [ ] Quand la préparation est rejouée sur un clone local auquel manque un enregistrement que le dépôt du client a reçu, la préparation s'arrête en disant que le clone n'est pas à jour, et le dépôt n'est pas modifié   (SC-04a)
- [ ] Quand la préparation est rejouée sur un dépôt déjà préparé, et que le dépôt du client ne peut pas être interrogé, la préparation s'arrête en le disant, sans tenir le clone pour à jour   (SC-04b)
- [ ] Quand le dépôt du client reçoit une publication de l'éditrice après que la préparation a été rejouée et avant l'envoi, l'envoi est refusé par le dépôt du client, et la publication de l'éditrice y figure toujours   (SC-04c)
