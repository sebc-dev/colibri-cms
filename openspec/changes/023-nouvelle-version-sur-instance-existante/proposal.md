## Why

Une instance livrée reste aujourd'hui figée à la version de sa livraison : rien ne dit comment lui
faire recevoir une version suivante du produit, ni ce qui garantit que le contenu publié et les
brouillons de l'éditrice y survivent. Le change 020 a écarté ce point de son périmètre, et
l'ADR-0035 a laissé une règle à écrire : entre la mise à niveau de la base et le déploiement, la
version en ligne tourne sur une base déjà mise à niveau.

Ce change sert l'Epic D, story « Déployer une nouvelle version sur une instance existante »
(`docs/roadmap.md`). Il couvre FR-105 et FR-106, et produit la preuve de SC-008. Il vient maintenant
parce qu'une instance témoin est en service depuis le 2026-12-08, livrée depuis `v0.1.1`, et que
l'outil de livraison vient d'être durci (changes 021 et 022).

## What Changes

- **Passer une instance à une nouvelle version devient un geste écrit et outillé.** La préparation
  du dépôt, rejouée avec une version plus récente sur le dépôt d'une instance en service, remplace
  les fichiers du produit par ceux de cette version. Elle garde tels quels le contenu du site, le
  fichier d'instance et la branche des images.
- **Le fichier d'instance n'est plus à fournir pour une mise à jour.** Sur un dépôt déjà préparé,
  la préparation garde celui du dépôt quand aucun n'est désigné. Elle refuse si la nouvelle version
  ne l'admet plus.
- **Le dépôt d'un client dit quelle version il porte.** La préparation y inscrit la version posée.
- **Le geste refuse ce qui ferait reculer ou perdre** : une version plus ancienne que celle en
  place, et un clone local en retard sur le dépôt du client. Un refus laisse le dépôt intact.
- **Une règle tient les mises à niveau de la base** : une mise à niveau ne fait qu'ajouter. Elle ne
  retire ni ne renomme aucune table ni aucune colonne, et toute colonne ajoutée accepte les lignes
  que la version précédente écrit. Un contrôle du produit refuse une mise à niveau qui l'enfreint.
  La règle est figée par l'ADR-0037.
- **Un jeu figé par version livrée prouve l'absence de perte.** Une base garnie telle que la
  laissait une version livrée, et le contenu de dépôt que cette version écrivait, sont gardés avec
  les tests. La version en cours doit les relire sans rien perdre : brouillons, contenu publié,
  images, demandes et leur suite, adresse autorisée, moyen de reprise.
- **La procédure de livraison gagne un chapitre « Passer à une nouvelle version »**, qui place
  chaque geste dans sa session. L'intégrateur n'y reçoit qu'un accès au dépôt du client, retiré
  ensuite ; il n'entre pas dans le compte de la plateforme.
- **L'épreuve de SC-008 est jouée sur l'instance témoin** : passage à la première version
  étiquetée qui suit, constat du contenu avant et après, sortie conservée et datée.

Aucun changement cassant. Rien ne change pour l'éditrice ni pour le visiteur.

## Capabilities

### New Capabilities

- `mise-a-jour-d-instance` : faire passer une instance en service à une nouvelle version du produit,
  sans fichier propre à son client et sans perte du contenu publié ni des brouillons ; la règle que
  suivent les mises à niveau de la base, le jeu figé qui la prouve, la procédure et l'épreuve.

### Modified Capabilities

Aucune. La préparation rejouée avec la même version garde son comportement
(`livraison-d-instance`), et la commande de mise en ligne reste celle de l'ADR-0035.

## Impact

- **Outil de livraison** : `scripts/livraison.mjs` (geste `depot`) et
  `src/platform/instance/depot-du-client.ts` (décision de remplissage, version en place).
- **Base** : aucune mise à niveau nouvelle. Un contrôle statique lit `migrations/`.
- **Tests** : un jeu figé pour `v0.1.1` (base garnie, contenu de dépôt), des tests sur de vrais
  dépôts pour le geste, un test du contrôle des mises à niveau.
- **Documents durables** : l'ADR-0037 et l'invariant `I20` de `docs/architecture.md` (écrits avec ce
  change), un chapitre dans `docs/livraison.md`, une section du cahier de recette,
  la story cochée dans `docs/roadmap.md` à l'archivage.
- **Modèle d'architecture** : la description de la relation `integrateur -> github` ; aucune
  relation nouvelle.
- **Hors périmètre** : la reconstruction du site sans le CMS (FR-107→109, SC-011) ; le dossier
  d'instance et la passation à un tiers (FR-110→116, FR-119, SC-014) ; le retour à une version
  antérieure ; un indicateur de version visible dans l'administration.
