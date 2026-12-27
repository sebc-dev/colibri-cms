# 02 — Le dossier dit comment remettre le site en ligne, et où trouver la procédure de reconstruction

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/redeploiement.md`, `docs/dossier-d-instance/reconstruction.md`, `docs/security.md`, `tests/unit/dossier-d-instance-redeploiement.test.ts`

## Ce que ça livre

Un tiers qui reprend une instance n'a ni le dépôt du produit, ni le poste de l'intégrateur, ni sa
procédure de livraison : il n'a que les accès du client. Ce ticket écrit, dans le modèle de dossier
d'instance, la procédure qui remet le site en ligne depuis ces seuls accès, et la partie qui désigne
la procédure de reconstruction.

**La procédure de redéploiement** couvre trois situations, de la plus légère à la plus lourde, et
dit ce que chacune fait perdre :

1. **Relancer la mise en ligne** de la version que le dépôt du client porte : dans le compte de la
   plateforme du client, relancer la dernière construction. Rien n'est perdu.
2. **Remplacer une clé qui n'est plus acceptée.** La procédure dit à quoi cela se reconnaît :
   l'éditrice lit « Prévenez la personne qui s'occupe de votre site », et le journal du serveur porte
   `[publication] dépôt non abouti` avec `nature: 'acces-refuse'`. Elle dit que la clé du dépôt se
   retire d'elle-même après un an sans usage, et comment en poser une neuve dans une session du
   client. Rien n'est perdu, les brouillons restent en place.
3. **Refaire le raccordement du dépôt et la base** quand ils n'existent plus, avec les gestes `base`
   et `semer` de l'outil de livraison joués depuis un clone du dépôt du client, où l'outil est déjà
   déposé. Une base refaite perd les brouillons, la liste des demandes et l'adresse autorisée ; le
   contenu publié et les images sont gardés par le dépôt.

**La partie « reconstruction »** dit où se trouve la procédure qui rebâtit le site sans le produit :
le fichier `RECONSTRUIRE.md`, à la racine du dépôt du client. Elle n'en redonne aucun geste, pour
qu'il n'en existe qu'un texte.

`docs/security.md` perd sa consigne d'exploitation « en attente du dossier d'instance » (la clé du
dépôt qui meurt après un an sans usage) : le dossier la reprend, `docs/security.md` y renvoie.

## Décisions à respecter

- **Le titre de la procédure de redéploiement est « Remettre le site en ligne ».** Une autre partie
  du dossier, écrite avec les mots de l'éditrice, la désigne par ce titre exact : il ne porte aucun
  terme de développeur. Le corps de la procédure s'adresse à un tiers et peut nommer les outils.
- Aucun geste n'exige un compte, une clé ou une intervention de l'intégrateur. Chaque geste ne
  demande que le compte de la plateforme du client, son dépôt et des outils que la procédure nomme.
- Les situations 2 et 3 récrivent, pour une session du client seule, les gestes 3 à 5 de
  `docs/livraison.md` (clés et raccordement, première construction et secrets, première connexion).
  La procédure ne renvoie pas à `docs/livraison.md` : le tiers ne l'a pas. Aucun geste neuf dans
  l'outil de livraison.
- La procédure dit en toutes lettres que la situation 3 n'a pas été rejouée par un tiers : elle ne
  réemploie que des gestes éprouvés à la livraison (arbitrage du 2026-12-26).
- Le modèle ne nomme ni l'intégrateur ni aucun de ses comptes, et ne porte aucune valeur
  d'identifiant : les deux contrôles posés par le ticket 01 lisent aussi ces fichiers.
- Le test lit les vrais fichiers, comme `tests/unit/procedure-de-reconstruction.test.ts`.
- Références : ADR-0021 (clé du dépôt), ADR-0035 (la mise en ligne s'exécute dans le compte du
  client), `docs/livraison.md`, `docs/RECONSTRUIRE.md`.

## Hors périmètre

- Un geste outillé de redéploiement ou de réétablissement.
- La procédure de publication et celle de réétablissement : autres tickets.
- Toute retouche de `RECONSTRUIRE.md` ou de l'outil de livraison.
- L'épreuve sur l'instance témoin : ticket 06.

## Critères

- [x] Chaque geste de la procédure de redéploiement ne demande que le compte de la plateforme du client, son dépôt et des outils que la procédure nomme   (SC-02a)
- [x] La procédure de redéploiement dit à quoi se reconnaît une clé du dépôt qui n'est plus acceptée, qu'elle se retire d'elle-même après un an sans usage, et comment en poser une neuve dans une session du client   (SC-02b)
- [x] La procédure de redéploiement dit qu'une base refaite perd les brouillons, la liste des demandes et l'adresse autorisée, et que le contenu publié et les images sont gardés par le dépôt   (SC-02c)
- [x] La partie « reconstruction » du dossier nomme le fichier de procédure à la racine du dépôt du client et ne redonne aucun de ses gestes   (SC-02d)
