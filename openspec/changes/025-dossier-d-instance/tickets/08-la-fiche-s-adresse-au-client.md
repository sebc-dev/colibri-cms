# 08 — La fiche s'adresse au client

**Bloqué par :** 07
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/fiche-d-instance.md`, `docs/dossier-d-instance/README.md`, `docs/dossier-d-instance/reetablissement.md`, `docs/livraison.md`, `tests/unit/dossier-d-instance-fiche-client.test.ts`, `tests/unit/dossier-d-instance-fiche.test.ts`, `tests/unit/dossier-d-instance-rangement.test.ts`

## Ce que ça livre

La fiche d'instance est remise au client, qui la garde et la relit seul. Trois de ses passages ne
lui parlaient pas (arbitrage du 2026-12-28, à la lecture de la fiche) :

- son introduction s'adressait à la personne qui remplit la fiche, pas à celle qui la reçoit ;
- elle donnait l'adresse du site, puis faisait composer celle de l'administration ;
- sa section sur la récupération des comptes demandait un oui ou un non sans dire pourquoi, et
  posait la question pour la boîte de l'adresse autorisée elle-même.

Après ce ticket, la fiche commence par ce qu'elle fait remplir. Elle demande l'adresse du site et
l'adresse de l'administration, chacune en entier. Sa dernière section dit d'abord ce qui est en
jeu, puis pose sa question pour trois comptes.

## Décisions à respecter

- **Le texte de la fiche est arrêté par l'humain.** Il se recopie tel quel, entre les deux lignes de
  tirets, sans rien ajouter avant, entre ni après :

  ----
  # Fiche d'instance

  ## Le site

  - Adresse du site : ______
  - Adresse de l'administration : ______

  ## Les comptes

  Pour chaque compte, le nom au titre duquel il est ouvert.

  | Compte | Ouvert au nom de |
  |---|---|
  | Compte de la plateforme | |
  | Compte du dépôt | |
  | Nom de domaine, chez son registraire | |
  | Boîte de l'adresse autorisée (l'adresse e-mail qui ouvre l'administration) | |

  ## Les comptes qui dépendent de la boîte de l'adresse autorisée

  Quand on a oublié le mot de passe d'un compte, le lien pour le refaire arrive dans une boîte e-mail. Si cette
  boîte est celle de l'adresse autorisée et qu'elle est perdue, le compte l'est aussi. Le compte de la plateforme
  compte le plus : c'est lui qui permet de rendre l'administration à l'éditrice quand elle a perdu sa boîte.

  Pour chaque compte, écrire oui s'il se récupère par la boîte de l'adresse autorisée, non s'il se récupère
  autrement.

  - Compte de la plateforme : ______
  - Compte du dépôt : ______
  - Nom de domaine, chez son registraire : ______
  ----

- La fiche n'a plus d'introduction. La règle « ni valeur ni lieu de rangement » reste dite par la
  présentation du dossier (`README.md`), et la consigne de remplissage par la procédure de
  livraison.
- La fiche ne dit plus que l'administration s'ouvre à l'adresse du site suivie de `/admin`.
- La présentation du dossier décrit la fiche par ce qu'elle porte désormais : l'adresse du site et
  celle de son administration, les comptes et leurs titulaires, les comptes qui dépendent de la
  boîte de l'adresse autorisée.
- La partie « Après » de la procédure de réétablissement ne nomme que des lignes que la fiche porte
  encore : le titulaire de la boîte de l'adresse autorisée, et la réponse de chaque compte qui se
  récupérait par l'ancienne boîte.
- La procédure de livraison dit ce que l'intégrateur remplit avec le client : les deux adresses,
  les comptes, leurs titulaires, les comptes qui dépendent de la boîte de l'adresse autorisée.
- **Dérogation de test, arbitrée par l'humain.** Trois tests exigent le texte retiré : `SC-01d`
  dans `tests/unit/dossier-d-instance-fiche.test.ts` (quatre lignes de récupération, « boîte e-mail
  de l'éditrice »), et, dans `tests/unit/dossier-d-instance-rangement.test.ts`, la phrase de
  l'introduction que cherche `SC-07a` et le test `SC-07b` (la mention de `/admin`). Leur retouche
  revient à l'humain seul et se commite à part, avant l'implémentation. Aucun agent ne touche ces
  deux fichiers. Les autres tests de ces fichiers restent tels quels et doivent passer.
- Les tests neufs de ce ticket vont dans un fichier à eux.
- Le dossier ne nomme toujours ni l'intégrateur ni aucune valeur, et ne demande toujours aucun lieu
  de rangement : les contrôles existants du modèle restent verts.
- Références : `docs/vision.md` (FR-110 à FR-113), `docs/livraison.md`, `docs/dossier-d-instance/`.

## Hors périmètre

- Les autres questions relevées à la lecture du dossier par un tiers (noms d'écran, signes de
  réussite, durées) : l'épreuve de passation dira lesquelles gênent, et une suite à part les
  reprendra.
- Les procédures de redéploiement, de publication et de reconstruction.
- L'écran « Aide » de l'administration.
- `docs/vision.md` : FR-113 y dit « la boîte e-mail de l'éditrice », qui est la boîte de l'adresse
  autorisée ; sa réécriture revient à l'humain.
- La mise en forme du dossier.

## Critères

- [ ] La fiche à remplir demande l'adresse du site et l'adresse de l'administration, chacune sur sa ligne à remplir, sans demander d'en composer une   (SC-08a)
- [ ] La fiche à remplir commence par ce qu'elle fait remplir, sans texte adressé à la personne qui la remplit   (SC-08b)
- [ ] La fiche à remplir explique qu'un compte récupéré par la boîte de l'adresse autorisée se perd avec elle, puis demande, pour le compte de la plateforme, le compte du dépôt et le nom de domaine, s'il se récupère par elle   (SC-08c)
