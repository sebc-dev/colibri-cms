## Why

L'épreuve de livraison jouée du 29 novembre au 8 décembre 2026 sur des comptes témoins (PR #390) a
montré que l'outil de livraison ne se laisse pas employer tel que `docs/livraison.md` l'écrit : la
procédure a dû gagner des contournements, et deux de ses défauts laissent l'identité de
l'intégrateur entrer dans le dépôt du client. Ce change corrige l'outil avant la première livraison
à un vrai client. Il sert l'Epic D, story « Déployer une instance au nom du client » (livrée par le
change 020), et les exigences FR-098 et SC-013 : aucun identifiant de l'intégrateur chez le client.

## What Changes

- **L'outil trouve seul la commande de la plateforme.** Les gestes `base`, `semer` et `inventaire`
  lancent la commande installée avec le produit, sans réglage du poste. Une commande introuvable est
  nommée comme telle ; le message n'accuse plus la connexion.
- **BREAKING — L'inventaire s'écrit à un emplacement désigné, hors de tout dépôt versionné.** Le
  geste `inventaire` reçoit cet emplacement à l'appel et refuse un emplacement situé dans un dépôt
  versionné, celui du client compris. Il n'écrit plus dans le clone du dépôt du client, où le
  fichier, qui porte l'adresse de l'intégrateur, risquait d'être enregistré.
- **La clé d'accès de l'intégrateur ne sert qu'à deux lectures.** L'inventaire ne la confie plus à
  la commande de la plateforme, qui emploie sa propre connexion. La clé ne porte plus que la lecture
  des membres du compte et celle du déclencheur : deux permissions en lecture au lieu de trois.
- **L'inventaire relève l'horaire du déclencheur en service.** Il le lit sur la plateforme, dans le
  compte du fichier d'instance, au lieu d'écrire « non relevé ».
- **Les enregistrements que la préparation pose portent toujours l'identité neutre de la
  livraison**, quelle que soit l'identité réglée sur le poste.
- **Le contrôle d'instance lit aussi l'historique du dépôt.** Il refuse un dépôt dont un
  enregistrement porte un identifiant à proscrire, dans son auteur, dans celui qui l'a posé ou dans
  son message, sur la branche principale comme sur la branche des images. Il lit aussi le contenu
  des anciennes versions des fichiers, même retirés depuis : un identifiant à proscrire ou une
  valeur à forme de clé d'accès qui y figure est refusé (décidé avec l'humain le 2026-12-08).
- `docs/livraison.md` et la section « Livraison » du cahier de recette perdent les contournements
  devenus inutiles et décrivent les gestes tels qu'ils sont.

Hors périmètre, décidé avec l'humain le 2026-12-08 : la forme de la clé des adresses (clé
d'utilisateur ou clé du compte), qui demande une épreuve dans une session du client et n'est pas un
défaut de l'outil. La procédure garde la forme éprouvée et sa mention.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `livraison-d-instance` : la préparation du dépôt pose ses enregistrements sous l'identité neutre
  de la livraison ; l'inventaire s'écrit à un emplacement désigné hors de tout dépôt versionné,
  relève l'horaire du déclencheur en service et ne confie pas la clé de l'intégrateur à la commande
  de la plateforme ; les gestes trouvent leurs commandes sans réglage du poste et nomment une
  commande introuvable.
- `configuration-d-instance` : le contrôle d'instance refuse un identifiant désigné de l'intégrateur
  trouvé dans l'historique du dépôt (auteur, message, anciennes versions des fichiers), et plus
  seulement dans ses fichiers versionnés ; il refuse de même une valeur à forme de clé d'accès
  restée dans une ancienne version d'un fichier.

## Impact

- **Code** : `scripts/livraison.mjs` (gestes `inventaire`, `depot`, `controler`, lancement des
  commandes), `src/platform/instance/plateforme-de-livraison.ts` (message d'une commande
  introuvable), `src/platform/instance/inventaire.ts` (horaire du déclencheur),
  `src/platform/instance/controle.ts` (lecture de l'historique).
- **Tests** : `tests/unit/inventaire-de-livraison.test.ts`, `tests/unit/plateforme-de-livraison.test.ts`,
  `tests/unit/depot-du-client.test.ts`, `tests/unit/controle-d-instance*.test.ts`, et les tests
  statiques de l'outil.
- **Documents** : `docs/livraison.md`, `docs/cahier-de-test.md` (§ 51), commentaires de trace de
  `docs/architecture/context.c4`.
- **Ligne de commande de l'intégrateur** : l'appel de `inventaire` change (emplacement obligatoire).
  Aucun effet sur une instance en service, ni sur ce que voit l'éditrice.
- **Instance témoin** : son dépôt porte des enregistrements au nom du poste de l'intégrateur ; le
  contrôle le refusera désormais. Elle vit sur des comptes de test et n'est pas à relivrer.
- **Dépendances** : aucune nouvelle.
