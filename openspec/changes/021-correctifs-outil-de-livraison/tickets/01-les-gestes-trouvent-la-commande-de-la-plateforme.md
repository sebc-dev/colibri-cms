# 01 — Les gestes de l'outil de livraison trouvent la commande de la plateforme et nomment une commande introuvable

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/plateforme-de-livraison.ts`, `tests/unit/plateforme-de-livraison.test.ts`, `tests/unit/inventaire-de-livraison.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'intégrateur lance les gestes `base`, `semer` et `inventaire` de l'outil de livraison depuis un
clone du produit dont les dépendances sont installées, sans régler le chemin de recherche des
commandes de son poste. Quand une commande manque, le geste le dit en la nommant, au lieu d'accuser
la connexion.

**État du code.** L'accès réel aux commandes de l'outil lance `wrangler` par son seul nom : il est
cherché dans le `PATH` du poste, où il ne figure pas. Quand le lancement échoue faute de commande,
l'accès rend un code de sortie 1, et les gestes traduisent tout code non nul par « La connexion n'a
pas accès au compte … ». L'épreuve de livraison de décembre 2026 a buté là-dessus : la procédure
demande depuis d'ajouter `node_modules/.bin` au `PATH`.

**Ce que ce ticket livre** :

- L'accès réel remplace la commande `wrangler` par le chemin du binaire installé avec le produit
  (`node_modules/.bin/wrangler` sous la racine du produit, déduite de l'emplacement de l'outil). Les
  autres commandes (`git`, `gh`, `sh`) restent cherchées dans le `PATH` : ce sont des outils du
  poste. La résolution vit dans l'accès réel ; la logique sous `src/platform/instance/` continue de
  demander `wrangler` par son nom.
- Aucun repli sur le `PATH` pour `wrangler` : un binaire absent du clone est une commande
  introuvable, pas l'occasion de lancer une autre version.
- Le résultat d'une commande gagne un signal distinct « introuvable », posé quand le lancement
  échoue faute de commande. Les gestes le lisent avant le code de sortie et rendent « La commande
  « <nom> » est introuvable sur ce poste », avec, pour `wrangler`, l'invitation à jouer `npm ci` dans
  le clone du produit. Le message sur l'accès au compte reste réservé à une commande qui a bien été
  lancée et qui a échoué.
- `docs/livraison.md` perd le passage qui fait ajouter `node_modules/.bin` au `PATH` et la mention
  « spawn wrangler ENOENT ».

**Tests.** Unité, l'exécuteur de commandes doublé. Oracle : la commande réellement demandée, le
message rendu, l'absence de toute écriture. La résolution du chemin se teste comme une fonction pure
(racine du produit → chemin du binaire). Cas limites : `wrangler` absent ; `gh` absent pendant
l'inventaire ; commande présente qui échoue (le message d'accès doit rester).

**Hors périmètre** : remplacer `wrangler` par des appels directs à la plateforme ; vérifier la
version de `wrangler` ; installer les dépendances à la place de l'intégrateur.

**Références** : ADR-0034, ADR-0035 (`docs/adr/`), `docs/livraison.md`.

## Critères

- [x] Un geste qui agit sur la plateforme, lancé depuis un clone du produit dont les dépendances sont installées, sur un poste dont le chemin de recherche ne contient pas le dossier des outils du clone, lance la commande de la plateforme installée avec le produit   (SC-01a)
- [x] Un geste lancé alors qu'une commande dont il a besoin est introuvable échoue en nommant cette commande, et son message ne dit pas que la connexion n'a pas accès au compte   (SC-01b)
- [x] Un geste qui échoue parce qu'une commande est introuvable n'écrit rien, ni sur la plateforme, ni dans le dépôt du client, ni sur le poste   (SC-01c)
