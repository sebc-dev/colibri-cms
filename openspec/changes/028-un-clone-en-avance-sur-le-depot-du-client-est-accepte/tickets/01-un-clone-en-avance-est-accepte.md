# 01 — Un clone en avance sur le dépôt du client est accepté

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/platform/instance/preparation-du-depot.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/preparation-du-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot`. Rejouée sur un dépôt déjà
préparé, la préparation interroge le dépôt du client et refuse un clone local qui n'est pas à jour,
pour ne pas écraser ce que l'éditrice a publié depuis. Après ce ticket, elle accepte un clone **en
avance** — qui porte tout ce que le dépôt du client a reçu, plus des enregistrements pas encore
envoyés — et ne refuse que le clone auquel manque un enregistrement que ce dépôt a reçu (issue #470,
FR-105, FR-106).

**État du code.** Constaté sur `main` le 2026-12-30 : dès que le dernier enregistrement du dépôt du
client diffère de celui du clone, la préparation s'arrête avec « Le clone n'est pas à jour : il ne
porte pas le même dernier enregistrement que le dépôt du client ; le dépôt n'a pas été modifié. »,
même quand le clone est en avance. Rejoué sur de vrais dépôts : une nouvelle version préparée sans
être envoyée, puis la commande rejouée, donne ce refus. Il rend aussi fausse la promesse « rejouer la
même commande amorcera la branche des images » quand le passage arrêté avait posé un nouvel
enregistrement principal.

**Ce que ce ticket livre :**

- Quand les deux enregistrements diffèrent, la préparation demande à git si celui du dépôt du client
  est un ancêtre de celui du clone (`git merge-base --is-ancestor <enregistrement> HEAD`). Au code 0,
  elle se poursuit. À tout autre code, elle refuse avec le message actuel, au caractère près.
- La question n'est posée que si les enregistrements diffèrent : un clone à jour ne lance aucune
  commande de plus.
- Une lecture qui échoue ne vaut jamais « en avance » ; une commande introuvable suit le chemin des
  commandes introuvables, déjà posé.
- Le banc des vrais dépôts gagne un essai : un clone en avance d'un enregistrement non envoyé, sur
  lequel la préparation rejouée aboutit. L'essai du clone en retard, déjà au banc, reste tel quel.
- `docs/livraison.md`, au point sur le clone en retard, dit qu'un clone en avance est accepté.

**Hors périmètre.** Rapprocher le clone du dépôt du client à la place de la personne qui livre.
Distinguer dans le message un clone en retard d'un clone qui a divergé. La ligne « À envoyer » du
message final. L'outil n'envoie toujours rien lui-même.

## Critères

- [x] Quand la préparation est rejouée sur un clone local dont le dernier enregistrement suit celui que le dépôt du client a reçu, sans avoir été envoyé, elle ne dit pas que le clone n'est pas à jour, et elle se poursuit   (SC-01a)
- [x] Quand un passage a posé un nouvel enregistrement principal non envoyé puis s'est arrêté sur la branche des images, et que la même commande est rejouée, la préparation amorce la branche des images, et l'enregistrement principal est inchangé   (SC-01b)
- [x] Quand la préparation est rejouée sur un clone local qui porte un enregistrement non envoyé et auquel manque un enregistrement que le dépôt du client a reçu, elle s'arrête en disant que le clone n'est pas à jour, et le dépôt n'est pas modifié   (SC-01c)
- [x] Quand la préparation est rejouée sur un clone local qui ne connaît pas le dernier enregistrement que le dépôt du client a reçu, elle s'arrête en disant que le clone n'est pas à jour, et le dépôt n'est pas modifié   (SC-01d)
