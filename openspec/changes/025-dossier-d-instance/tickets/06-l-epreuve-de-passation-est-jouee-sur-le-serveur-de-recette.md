# 06 — L'épreuve de passation est jouée sur le serveur de recette

**Bloqué par :** 01, 02, 03, 04, 05, 07, 08
**Vérif :** observé
**Fichiers :** `docs/cahier-de-test.md`

## Ce que ça livre

Les tickets 01 à 05, 07 et 08 prouvent que le dossier d'instance dit ce qu'il doit dire, et que ses commandes
font ce qu'elles annoncent sur une base de test. Cela ne prouve pas la promesse : qu'un tiers, avec
les seuls accès aux comptes d'une instance en service et le dossier, la reprenne sans poser de
question à l'intégrateur (SC-014).

Ce ticket joue cette épreuve une fois, sur le serveur de recette (`colibri.sebc.dev`), et la
consigne au cahier de recette. L'instance témoin n'est plus en service depuis le 2026-12-28 : son
nom de domaine a été repris. Les comptes de la recette sont ceux de l'intégrateur ; ils tiennent
ici le rôle des comptes du client, et le dépôt de la recette celui du dépôt du client. L'épreuve
prouve donc que le dossier suffit aux gestes, pas que des comptes étrangers à l'intégrateur y
suffisent, et le cahier le dit. Le tiers travaille sur le texte brut du dossier, sans mise en
forme. L'épreuve joue, dans l'ordre :

1. Le remplissage de la fiche du serveur de recette, à la main, par l'humain, puis sa lecture par
   le tiers : il y trouve l'adresse du site et celle de l'administration, chaque compte dont les
   procédures se servent et son titulaire. La fiche ne demande aucun lieu de rangement.
2. La situation 1 de la procédure « Remettre le site en ligne » : relancer la mise en ligne.
3. La situation 2 : remplacer la clé du dépôt.
4. La publication d'une modification, par la procédure de publication, jusqu'au site public.
5. Le réétablissement vers une seconde adresse, avec création d'un nouveau code de secours, puis le
   retour à l'adresse autorisée d'origine par la même procédure.

## Décisions à respecter

- **L'épreuve se joue sur le serveur de recette, pas en local** (arbitrage du 2026-12-28) : presque
  tous les gestes des procédures se font dans les consoles de la plateforme et du dépôt, qu'un poste
  local n'a pas.
- **L'épreuve ne joue pas la situation 3** (raccordement et base refaits) : elle détruirait la base
  de l'instance éprouvée (arbitrage du 2026-12-26). Le cahier le dit.
- Elle reprend le cadre de l'épreuve de réversibilité (§ 54 du cahier de recette), sauf le lieu :
  tiers joué par l'agent dans un environnement neuf, sans dépôt du produit ; jouée en session avec
  l'humain ; un écart est consigné tel quel, sans retouche du produit ni du dossier pendant
  l'épreuve.
- Préalable : le serveur de recette porte la version du produit qui contient l'écran « Aide ».
- Gestes humains, non substituables : ouvrir puis fermer la session des comptes de la recette ;
  créer la clé du dépôt et la poser ; ajouter et faire vérifier l'adresse de destination ; créer le
  code de secours. Une clé ou un code ne passe jamais sous les yeux de l'agent ni dans la sortie.
  Ce que l'agent ne peut pas constater est remonté comme contrôle humain, pas attesté.
- **Le cahier est écrit après l'épreuve, depuis sa sortie.** Aucun verdict n'y entre avant d'avoir
  été constaté.
- À la fin : l'adresse de destination de test est retirée ; l'adresse autorisée d'origine est
  rétablie et vérifiée ; l'humain recrée le code de secours ; l'ancienne clé du dépôt, encore
  valable après son remplacement, est supprimée par l'humain ; la session est fermée.
- La sortie de l'épreuve est datée, relue pour toute clé ou adresse privée, et gardée hors du dépôt
  du produit et du dépôt de la recette. La fiche remplie n'entre dans aucun dépôt.
- Le cahier de recette gagne une section pour cette épreuve : préalables, gestes, verdict par
  critère, écarts, et ce que l'épreuve ne prouve pas.
- Références : `docs/cahier-de-test.md` § 51 et § 54, `docs/livraison.md`, `docs/security.md`,
  `docs/dossier-d-instance/`, `.claude/skills/recette/SKILL.md`.

## Hors périmètre

- Toute correction du dossier ou du produit pendant l'épreuve : un écart ouvre une suite à part.
- La situation 3 du redéploiement.
- Remonter une instance témoin sur un autre nom de domaine.
- Décider si cette épreuve suffit à tenir SC-014 dans la feuille de route : l'humain le dit après
  l'épreuve.
- La mise en forme du dossier.
- Un test automatisé de bout en bout : l'épreuve en tient lieu, une fois.

## Critères

- [ ] Le tiers, suivant la procédure de redéploiement du dossier rempli pour le serveur de recette, avec les seuls accès aux comptes de cette instance, relance la mise en ligne, et elle aboutit sans question à l'intégrateur   (SC-06a)
- [ ] Le tiers, suivant la procédure de publication du dossier sur le serveur de recette, rend une modification visible sur le site public   (SC-06b)
- [ ] Le tiers, suivant la procédure de réétablissement du dossier sur le serveur de recette, obtient que la nouvelle adresse ouvre l'administration, que l'ancien code de secours soit refusé, et qu'un nouveau code soit créé depuis l'écran « Code de secours »   (SC-06c)
- [ ] Le tiers trouve dans la fiche remplie pour le serveur de recette l'adresse du site et celle de l'administration, chaque compte dont les procédures se servent et son titulaire, et la fiche ne porte ni valeur ni lieu de rangement   (SC-06d)
- [ ] La sortie de l'épreuve, datée, est conservée hors du dépôt du produit et du dépôt de la recette, sans clé ni adresse privée   (SC-06e)
- [ ] La consignation de l'épreuve au cahier de recette dit que les comptes de l'instance éprouvée sont ceux de l'intégrateur, et que la reprise depuis des comptes qui lui sont étrangers n'est pas éprouvée   (SC-06f)
