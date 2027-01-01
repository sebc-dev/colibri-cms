## Why

L'épreuve de passation du change 025 (§ 56 de `docs/cahier-de-test.md`) a montré que le dossier
d'instance ne suffit pas partout : pour remplir la fiche, remplacer la clé du dépôt et rendre
l'administration à l'éditrice, il a fallu poser des questions à l'intégrateur. L'issue #514 en relève
treize manques. Ce change les comble.

Il sert l'Epic D, story « Dossier d'instance » (`docs/roadmap.md`), et couvre FR-111, FR-113, FR-114,
FR-115 et FR-119. Il vient maintenant parce qu'aucun dossier n'a encore été remis à un client depuis
cette épreuve.

## What Changes

- **La fiche se remplit à sa seule lecture.** Chaque compte y porte son fournisseur, le nom qui le
  désigne chez ce fournisseur et l'endroit où lire la réponse. Elle nomme le dépôt du site, prévoit le
  nom de domaine enregistré chez la plateforme, et dit quoi faire d'un compte qui dépend de la boîte de
  l'adresse autorisée.
- **« Remettre le site en ligne »** dit où se trouve « Retry build », désigne le dépôt que la clé neuve
  doit viser, et fait supprimer l'ancienne clé une fois la neuve éprouvée.
- **« Réétablir l'accès à l'administration »** dit quand aucun lien de vérification n'est à attendre,
  fait relever l'adresse en place avant de l'effacer, dit quoi vérifier quand le code de connexion
  n'arrive pas, et décrit le retour à une adresse déjà vérifiée.
- **« Publier »** décrit la connexion à l'administration, avec les mots de l'éditrice.
- La présentation du dossier et la procédure de livraison suivent ce que la fiche demande désormais.

Aucun changement cassant, aucun changement du produit.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `dossier-d-instance` : la fiche demande le dépôt, le fournisseur et le nom de chaque compte, dit où
  lire chaque réponse et quoi faire d'une dépendance ; les procédures de redéploiement et de
  réétablissement gagnent les précisions ci-dessus ; une exigence neuve fait décrire la connexion.

## Impact

- **Documents** : `docs/dossier-d-instance/` (présentation, fiche, redéploiement, publication,
  réétablissement) et `docs/livraison.md`, geste 6.
- **Tests** : un fichier neuf, qui lit ces textes.
- **Instances déjà livrées** : rien ne change chez elles ; leur fiche se complète à la main.
- **Hors périmètre** : l'adresse de test qui n'a rien reçu pendant l'épreuve, dont la cause n'est pas
  établie et qui demande une nouvelle épreuve ; l'absence de déconnexion dans l'administration ; le
  défaut du produit suivi par l'issue #511 ; les autres questions des lectures à froid.
