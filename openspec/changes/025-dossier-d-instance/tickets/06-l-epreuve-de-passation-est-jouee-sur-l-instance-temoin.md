# 06 — L'épreuve de passation est jouée sur l'instance témoin

**Bloqué par :** 01, 02, 03, 04, 05
**Vérif :** observé
**Fichiers :** `docs/cahier-de-test.md`

## Ce que ça livre

Les tickets 01 à 05 prouvent que le dossier d'instance dit ce qu'il doit dire, et que ses commandes
font ce qu'elles annoncent sur une base de test. Cela ne prouve pas la promesse : qu'un tiers, avec
les seuls accès du client et le dossier, reprenne l'instance d'un vrai client sans poser de question
à l'intégrateur (SC-014).

Ce ticket joue cette épreuve une fois, sur l'instance témoin, livrée sur des comptes qui ne sont pas
ceux de l'intégrateur, et la consigne au cahier de recette. Le tiers travaille sur le texte brut du
dossier, sans mise en forme. L'épreuve joue, dans l'ordre :

1. Le remplissage de la fiche de l'instance témoin, depuis son inventaire de livraison, puis sa
   lecture par le tiers : chaque compte et chaque identifiant se trouve au lieu que la fiche indique.
2. La situation 1 de la procédure « Remettre le site en ligne » : relancer la mise en ligne.
3. La situation 2 : remplacer la clé du dépôt.
4. La publication d'une modification, par la procédure de publication, jusqu'au site public.
5. Le réétablissement vers une seconde adresse, avec création d'un nouveau code de secours, puis le
   retour à l'adresse autorisée d'origine par la même procédure.

## Décisions à respecter

- **L'épreuve ne joue pas la situation 3** (raccordement et base refaits) : elle détruirait la base
  de l'instance témoin (arbitrage du 2026-12-26). Le cahier le dit.
- Elle reprend le cadre de l'épreuve de réversibilité (§ 54 du cahier de recette) : instance témoin,
  jamais le serveur de recette ; tiers joué par l'agent dans un environnement neuf, sans dépôt du
  produit ; jouée en session avec l'humain ; un écart est consigné tel quel, sans retouche du
  produit pendant l'épreuve.
- Gestes humains, non substituables : ouvrir puis fermer la session du client ; ajouter et faire
  vérifier l'adresse de destination ; créer le code de secours. Ce que l'agent ne peut pas constater
  est remonté comme contrôle humain, pas attesté.
- À la fin : l'adresse de destination de test est retirée, l'adresse autorisée d'origine est
  rétablie et vérifiée, la session du client est fermée.
- La sortie de l'épreuve est datée, relue pour toute clé ou adresse privée, et gardée hors du dépôt
  du produit et du dépôt du client. La fiche remplie du témoin n'entre dans aucun dépôt.
- Le cahier de recette gagne une section pour cette épreuve : préalables, gestes, verdict par
  critère, écarts.
- Références : `docs/cahier-de-test.md` § 54, `docs/livraison.md`, `docs/security.md`.

## Hors périmètre

- Toute correction du dossier ou du produit pendant l'épreuve : un écart ouvre une suite à part.
- La situation 3 du redéploiement.
- La mise en forme du dossier.
- Un test automatisé de bout en bout : l'épreuve en tient lieu, une fois.

## Critères

- [ ] Le tiers, suivant la procédure de redéploiement du dossier de l'instance témoin avec les seuls accès du client, relance la mise en ligne, et elle aboutit sans question à l'intégrateur   (SC-06a)
- [ ] Le tiers, suivant la procédure de publication du dossier sur l'instance témoin, rend une modification visible sur le site public   (SC-06b)
- [ ] Le tiers, suivant la procédure de réétablissement du dossier sur l'instance témoin, obtient que la nouvelle adresse ouvre l'administration, que l'ancien code de secours soit refusé, et qu'un nouveau code soit créé depuis l'écran « Code de secours »   (SC-06c)
- [ ] Le tiers trouve chaque compte et chaque identifiant aux lieux que la fiche de l'instance témoin indique, et la fiche ne porte aucune valeur   (SC-06d)
- [ ] La sortie de l'épreuve, datée, est conservée hors du dépôt du produit et du dépôt du client, sans clé ni adresse privée   (SC-06e)
