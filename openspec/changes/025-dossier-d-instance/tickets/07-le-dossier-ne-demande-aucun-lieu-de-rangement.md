# 07 — Le dossier ne demande aucun lieu de rangement

**Bloqué par :** 01, 02, 05
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/README.md`, `docs/dossier-d-instance/fiche-d-instance.md`, `docs/dossier-d-instance/redeploiement.md`, `docs/dossier-d-instance/reetablissement.md`, `docs/livraison.md`, `tests/unit/dossier-d-instance-rangement.test.ts`, `tests/unit/dossier-d-instance-fiche.test.ts`

## Ce que ça livre

Le dossier d'instance demandait, pour chaque clé, chaque mot de passe et le code de secours, le lieu
où il est rangé. Ce lieu relève du client seul : l'intégrateur n'a ni à le demander ni à l'inscrire,
et aucune procédure du dossier ne s'en sert (arbitrage du 2026-12-28). Un repreneur n'entre pas dans
un compte en lisant un mot de passe : le client l'invite.

Après ce ticket, la fiche d'instance ne recense plus que ce que la livraison sait et que le client
risque d'oublier : l'adresse du site, les comptes ouverts pour lui et le nom au titre duquel chacun
l'est, et les comptes dont la récupération passe par la boîte e-mail de l'éditrice. Elle dit que le
rangement des accès appartient au client. Les procédures ne renvoient plus à un lieu que la fiche
désignerait, et la livraison ne fait plus inscrire où le dossier est gardé.

L'adresse du site entre dans la fiche parce qu'un tiers qui n'a que le dossier n'y lit nulle part
où est l'administration : c'est un fait de la livraison, pas un rangement.

## Décisions à respecter

- **La fiche reste la deuxième partie du dossier**, sous le même nom de fichier. Elle n'en sort pas
  pour devenir une annexe : sans les rangements, elle ne porte plus que des noms de comptes.
- La fiche perd trois sections : « Les identifiants et leur rangement », « Le code de secours » et
  « Le lieu du dossier ». Elle garde « Les comptes » et « La récupération des comptes », telles
  qu'elles sont. Elle gagne une ligne pour l'adresse du site, qui dit que l'administration s'ouvre
  à cette adresse suivie de `/admin`.
- La fiche dit, en une phrase, qu'elle ne demande ni valeur ni lieu de rangement, et que le client
  range ses mots de passe, ses clés et son code de secours comme il l'entend. Le code de secours
  n'y est nommé que dans cette phrase.
- « Remettre le site en ligne », situation 2 : la clé neuve, une fois posée dans la plateforme,
  n'est gardée nulle part ailleurs ; perdue, elle se remplace par cette même situation. La
  procédure ne dit plus de la ranger au lieu que la fiche désigne.
- « Remettre le site en ligne », situation 3, et « Réétablir l'accès à l'administration » :
  l'éditrice range son nouveau code de secours où elle l'entend. La partie « Après » du
  réétablissement fait mettre à jour, dans la fiche, la boîte de l'adresse autorisée et sa
  récupération, rien d'autre.
- La présentation du dossier (`README.md`) décrit la fiche par ce qu'elle porte désormais, et dit
  que le dossier ne porte ni valeur ni lieu de rangement.
- La procédure de livraison fait remplir la fiche avec le client, puis remettre le dossier au
  client, qui le garde dans un espace à lui. Elle ne fait plus inscrire ce lieu dans la fiche. Elle
  fait toujours retirer le dossier rempli de tout espace de l'intégrateur.
- **Dérogation de test, arbitrée par l'humain.** Trois tests du ticket 01, dans
  `tests/unit/dossier-d-instance-fiche.test.ts`, exigent le comportement retiré : `SC-01b` (une
  ligne par clé, avec un lieu de rangement), `SC-01c` (le lieu du code de secours) et, dans
  `SC-01e`, l'assertion « inscrire ce lieu ». Leur retouche revient à l'humain seul et se commite à
  part, avant l'implémentation : `SC-01b` et `SC-01c` sont retirés, `SC-01e` perd cette seule
  assertion. Aucun agent ne touche ce fichier. Les tests `SC-01a`, `SC-01d`, `SC-01f`, `SC-01g` et
  `SC-01h` restent tels quels et doivent passer.
- Les tests neufs de ce ticket vont dans un fichier à eux.
- Le dossier ne nomme toujours ni l'intégrateur ni aucune valeur : les contrôles existants du
  modèle restent verts.
- Références : `docs/vision.md` (FR-110 à FR-113), `docs/livraison.md`, `docs/dossier-d-instance/`.

## Hors périmètre

- Les autres questions relevées à la lecture du dossier par un tiers (noms d'écran, signes de
  réussite, durées) : l'épreuve de passation dira lesquelles gênent, et une suite à part les
  reprendra.
- L'écran « Aide » de l'administration : son texte ne parle d'aucun rangement.
- L'outil de livraison et l'inventaire : inchangés.
- La mise en forme du dossier.

## Critères

- [ ] La fiche à remplir ne demande ni la valeur ni le lieu de rangement d'aucune clé, d'aucun mot de passe ni du code de secours, et dit que ce rangement appartient au client   (SC-07a)
- [ ] La fiche à remplir demande l'adresse du site, et dit que l'administration s'ouvre à cette adresse suivie de `/admin`   (SC-07b)
- [ ] Aucune procédure du modèle de dossier ne demande de ranger une clé ou un code à un lieu que la fiche désignerait   (SC-07c)
- [ ] La procédure de livraison, suivie jusqu'à son dernier geste, fait remplir la fiche avec le client, puis remettre le dossier au client, qui le garde dans un espace à lui   (SC-07d)
