# 01 — La fiche d'instance recense les comptes et les rangements, et la livraison remet le dossier au client

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/README.md`, `docs/dossier-d-instance/fiche-d-instance.md`, `docs/livraison.md`, `tests/unit/dossier-d-instance-fiche.test.ts`, `tests/unit/dossier-d-instance-controles.test.ts`

## Ce que ça livre

Le produit promet qu'un site livré survit à la disparition de l'intégrateur. Le jour où un autre
prestataire reprend une instance, rien ne lui dit aujourd'hui quels comptes existent, à quel nom, ni
où chaque clé est rangée. Ce ticket ouvre le **modèle de dossier d'instance**, commun à tous les
clients, par ses deux premières parties, et fait entrer sa remise dans la procédure de livraison.

- **La présentation** dit ce qu'est le dossier, à qui il s'adresse (un tiers qui n'a que les accès du
  client), et l'ordre de ses six parties : présentation, fiche, redéploiement, publication,
  reconstruction, réétablissement. Elle porte en tête une règle à l'adresse de celui qui mettra le
  dossier en forme : la mise en forme habille le texte, elle ne retire ni ne réécrit aucun geste, et
  n'ajoute aucun renvoi vers l'intégrateur.
- **La fiche à remplir** reçoit, pour une instance : chaque compte et le nom au titre duquel il est
  ouvert ; chaque identifiant que l'instance emploie, avec le lieu où il est rangé ; les comptes dont
  la récupération dépend de la boîte e-mail de l'éditrice ; le lieu où le dossier lui-même est
  déposé. Elle demande des lieux, jamais des valeurs.
- **La procédure de livraison** gagne un geste, après l'inventaire : remplir la fiche, remettre le
  dossier au client dans un espace à lui, inscrire ce lieu dans la fiche, puis retirer le dossier
  rempli de tout espace de l'intégrateur.
- **Deux contrôles** lisent tout ce que le dossier `docs/dossier-d-instance/` contient, parties à
  venir comprises : aucun identifiant de l'intégrateur, aucune valeur de la forme d'une clé d'accès
  ou d'un code de secours.

## Décisions à respecter

- Un fichier Markdown par partie, en Markdown simple : titres, listes numérotées, tableaux, blocs de
  commandes. Aucune mise en page.
- La fiche prolonge l'inventaire de livraison. Ses lignes « identifiants » reprennent les noms que
  l'inventaire liste (la liste des clés que le produit sait lire, dans
  `src/platform/instance/inventaire.ts`), plus trois lignes que l'inventaire ne peut pas connaître :
  le code de secours, le mot de passe de chaque compte, le nom de domaine chez son registraire. Le
  test lit cette liste dans le code, il n'en tient aucune copie. Une clé que le produit sait lire
  mais que l'instance n'a pas posée garde sa ligne.
- La fiche n'a aucune colonne « valeur ». Elle dit que le code de secours ne s'y écrit jamais et que
  rien de ce qu'elle porte ne permet de le retrouver. Elle ne donne que des lieux, jamais un chemin
  d'accès complet ni un mot de passe.
- La fiche remplie ne va dans aucun dépôt, comme l'inventaire. L'espace où le client range le
  dossier n'est pas plus ouvert que les comptes et les rangements que le dossier décrit ; la
  livraison fait choisir cet espace par le client.
- Le contrôle « aucun identifiant de l'intégrateur » emploie le même jugement que le geste
  `controler --proscrire` de l'outil de livraison (`scripts/livraison.mjs`), avec une liste
  d'identifiants composée dans le test. Le contrôle « aucune valeur » emploie le jugement « forme
  d'une clé d'accès » du contrôle d'instance. Les tests lisent les vrais fichiers, comme
  `tests/unit/procedure-de-reconstruction.test.ts` lit `docs/RECONSTRUIRE.md`.
- Références : ADR-0032 (le code de secours n'est gardé qu'en empreinte), ADR-0034 (aucune valeur
  d'instance hors d'`instance.json`), `docs/security.md`.

## Hors périmètre

- Les quatre procédures (redéploiement, publication, reconstruction, réétablissement) : tickets
  suivants. La présentation les annonce sans les écrire.
- La mise en forme du dossier (charte, PDF, impression).
- Le dépôt automatique du dossier chez le client par l'outil de livraison : l'outil ne change pas.
- Toute fiche remplie : le produit ne porte que le modèle.

## Critères

- [x] La fiche à remplir demande, pour le compte de la plateforme, le compte du dépôt, le nom de domaine et la boîte de l'adresse autorisée, le nom au titre duquel chacun est ouvert   (SC-01a)
- [x] Pour chaque clé que l'inventaire de livraison liste, la fiche porte une ligne avec un lieu de rangement à renseigner et aucune place pour sa valeur   (SC-01b)
- [x] La fiche demande où l'éditrice range son code de secours, et dit que le code ne s'écrit ni dans la fiche ni dans le dossier   (SC-01c)
- [x] La fiche demande, pour chaque compte, si sa récupération passe par la boîte e-mail de l'éditrice   (SC-01d)
- [x] La procédure de livraison, suivie jusqu'à son dernier geste, fait remplir la fiche, remettre le dossier au client dans un espace à lui, et inscrire ce lieu dans la fiche   (SC-01e)
- [x] La procédure de livraison, suivie jusqu'à son dernier geste, fait retirer le dossier rempli de tout espace de l'intégrateur   (SC-01f)
- [x] Le contrôle du produit, lisant le modèle de dossier avec les identifiants de l'intégrateur désignés, n'en trouve aucun   (SC-01g)
- [x] Le contrôle du produit, lisant le modèle de dossier, n'y trouve aucune valeur de la forme d'une clé d'accès ni d'un code de secours   (SC-01h)
