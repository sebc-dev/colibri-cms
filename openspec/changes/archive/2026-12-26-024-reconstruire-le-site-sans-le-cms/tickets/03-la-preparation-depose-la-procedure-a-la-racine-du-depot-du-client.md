# 03 — La préparation dépose la procédure à la racine du dépôt du client

**Bloqué par :** 02
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

La procédure de reconstruction existe dans le produit depuis le ticket 02, mais le dépôt d'un
client ne la porte pas : la préparation exclut `docs/`, où elle vit. Le jour où le client part, le
tiers qui reçoit son dépôt n'y trouve donc rien qui dise comment le rebâtir.

Après ce ticket, tout dépôt préparé porte la procédure à sa racine, sous le nom `RECONSTRUIRE.md`.

**Ce que ce ticket livre :**

- La préparation lit le texte de la procédure dans la version désignée du produit et le pose à la
  racine de l'arbre composé, au même endroit et au même moment que `VERSION`.
- Le fichier est posé sur un dépôt vide comme sur un dépôt déjà préparé. Rejouée avec une version
  plus récente, la préparation remplace le fichier par celui de cette version.
- Le fichier est identique, octet pour octet, d'un client à l'autre pour une même version.
- Un dépôt préparé passe toujours le contrôle d'instance.
- Depuis un dépôt préparé, la commande `npm run reconstruire` aboutit : le banc joue la commande
  que la procédure cite.
- La procédure de livraison (`docs/livraison.md`) dit que la préparation pose ce fichier, et qu'un
  client déjà livré le reçoit au prochain passage de version.

**État du code.** Le geste `depot` de `scripts/livraison.mjs` compose l'arbre du dépôt depuis une
étiquette du produit, en retire les exclusions (`docs/` en fait partie), garde `content/` et pose
`instance.json` et `VERSION`. La logique décidable vit dans
`src/platform/instance/depot-du-client.ts`. Le banc des vrais dépôts
(`scripts/batir-site-jetable.mjs`, partie `depot-du-client/`) joue le geste avec git depuis un
produit jetable à deux étiquettes, vers des clones vides ou déjà préparés, puis lance une
construction réelle sur chaque dépôt préparé ; tout est consigné dans un `resultat.json` que le
test statique juge. Le texte de la procédure est `docs/RECONSTRUIRE.md` depuis le ticket 02 ; la
commande de reconstruction existe depuis le ticket 01.

**Décisions à respecter.**

- La source reste sous `docs/` dans le produit : la procédure n'existe ni à la racine du produit,
  ni en double chez le client.
- Le texte est lu dans la version désignée, pas dans l'arbre de travail : le client reçoit la
  procédure de la version qu'il reçoit.
- Tout est composé et vérifié avant la première écriture dans le dépôt : un refus le laisse intact.
- Si la version désignée ne porte pas la procédure, la préparation ne pose aucun fichier et retire
  celui qu'un dépôt déjà préparé porterait : c'est le retour arrière prévu.
- Aucune lecture nouvelle du fichier d'instance (I19). La clé d'accès de la personne qui livre
  n'est confiée à aucune commande que le geste lance.
- Les tests unitaires jugent la logique décidable ; le banc joue le geste sur de vrais dépôts et
  le test statique juge sa consigne (ADR-0014).

**Hors périmètre.** Le contenu de la procédure (02). L'épreuve sur une instance réelle, et le
passage de l'instance témoin à la version qui porte la procédure (05). Toute autre exigence de la
préparation, qui reste ce qu'elle est.

**Références.** `design.md` (D2) et `security-review.md` (menace 1) du change, ADR-0014, ADR-0034,
invariants I8 et I19, `docs/livraison.md` › « Passer à une nouvelle version ».

## Critères

- [x] Quand la préparation aboutit sur un dépôt vide, la racine du dépôt porte le fichier de procédure de reconstruction   (SC-03a)
- [x] Quand la préparation est rejouée avec une version plus récente sur un dépôt déjà préparé, le fichier de procédure du dépôt est celui de la nouvelle version   (SC-03b)
- [x] Quand deux dépôts de clients sont préparés depuis la même version avec deux fichiers d'instance, leurs fichiers de procédure sont identiques   (SC-03c)
- [x] Quand le contrôle d'instance est lancé sur un dépôt préparé, en désignant des identifiants qui n'y figurent pas, le contrôle rend « prêt »   (SC-03d)
