# 02 — L'inventaire de livraison s'écrit à l'emplacement désigné, hors de tout dépôt versionné

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/inventaire.ts`, `tests/unit/inventaire-de-livraison.test.ts`, `docs/livraison.md`, `docs/cahier-de-test.md`

## Ce que ça livre

L'inventaire de livraison porte l'adresse de l'intégrateur et celle du client. L'intégrateur désigne
désormais, à l'appel, le dossier où il s'écrit, et l'outil refuse un dossier situé dans un dépôt
versionné : le fichier ne peut plus être enregistré puis envoyé par mégarde.

**État du code.** Le geste `inventaire <dépôt> <adresse du client>` écrit `inventaire-<date>.md`
dans le clone du dépôt du client. La procédure demande de l'en sortir aussitôt et de ne jamais
l'enregistrer.

**Ce que ce ticket livre** :

- L'appel devient `inventaire <dépôt> <adresse du client> --sortie <dossier>`. `--sortie` est
  obligatoire : sans lui, le geste rend le code d'usage 2 et rappelle la forme de l'appel, comme les
  autres gestes.
- Avant toute lecture sur la plateforme, l'outil demande au poste si le dossier désigné est dans un
  arbre de travail git (`git -C <dossier> rev-parse --is-inside-work-tree`, par l'accès aux
  commandes). Une réponse positive refuse le geste en le disant. Ce seul contrôle couvre le clone du
  client, le clone du produit et tout autre dépôt, y compris par un lien symbolique.
- Un dossier qui n'existe pas est refusé en le disant : l'outil ne crée pas de dossier.
- Un refus ne fait partir aucune commande vers la plateforme et n'écrit rien.
- Le dossier désigné est toujours passé à `git` comme un argument distinct, jamais interpolé dans
  une chaîne de shell : un dossier dont le nom commence par un tiret ou porte un point-virgule est
  lu comme un chemin.
- Le fichier de l'inventaire est écrit lisible de son seul propriétaire.
- `docs/livraison.md` (geste 6) donne le nouvel appel et perd la consigne de sortir l'inventaire du
  clone du client. La section « Livraison » de `docs/cahier-de-test.md` suit.

**Tests.** Unité, les accès doublés (lecture, commandes, écriture). Oracle : le chemin écrit, le
message de refus, la liste des commandes lancées. Cas limites : dossier dans le clone du client ;
dossier dans un autre dépôt ; dossier inexistant ; `--sortie` absent ou sans valeur ; nom de dossier
commençant par un tiret ; nom portant un point-virgule (aucune autre commande ne part).

**Hors périmètre** : où l'inventaire se range chez le client ; chiffrer le fichier ; écraser ou
non un inventaire du même jour (comportement inchangé).

**Références** : ADR-0005, ADR-0035 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`.

## Critères

- [x] L'inventaire lancé en désignant un emplacement situé hors de tout dépôt versionné écrit son fichier daté à cet emplacement, et aucun fichier n'est écrit dans le clone du dépôt du client   (SC-02a)
- [x] L'inventaire lancé en désignant un emplacement situé dans le clone du dépôt du client est refusé en le disant ; aucun inventaire n'est écrit et aucune lecture ne part vers la plateforme   (SC-02b)
- [x] L'inventaire lancé en désignant un emplacement situé dans un dépôt versionné autre que celui du client est refusé en le disant, et aucun inventaire n'est écrit   (SC-02c)
- [x] L'inventaire lancé sans désigner d'emplacement est refusé en rappelant la forme de l'appel, et aucun inventaire n'est écrit   (SC-02d)
