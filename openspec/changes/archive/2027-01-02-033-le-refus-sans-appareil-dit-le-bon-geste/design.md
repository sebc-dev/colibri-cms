## Context

Voir `proposal.md` — Why pour la motivation. Constats relevés sur `main` (`0b8139d`).

- `src/pages/admin/connexion.astro` ne cherche pas le code quand le navigateur n'envoie pas le cookie
  `identifiant-appareil`, ou l'envoie vide : elle affiche la raison `introuvable`, « Ce code n'est pas
  reconnu. Vérifiez-le et retapez-le. »
- `introuvable` est aussi le verdict d'un code inconnu saisi avec un identifiant ; là, retaper est bien le
  geste utile.
- Les raisons (`RaisonRefus`, `src/core/auth/verdict.ts`) sont des verdicts rendus sur un code cherché en
  base. Leurs textes vivent dans la table des refus de `src/admin/textes.ts`.

## Goals / Non-Goals

**Goals :**

- Que le refus dise le geste qui débloque : demander un nouveau code.
- Que le texte soit vrai quel que soit le code saisi.

**Non-Goals :**

- Reconnaître un code saisi sans identifiant : la liaison à l'appareil (ADR-0001, FR-120) l'interdit.
- Poser un identifiant à la soumission d'un code (exigence du change 030).

## Decisions

**D1 — Un texte dédié, car aucun texte existant n'est vrai dans tous les cas.** Sans identifiant, le code
n'est pas cherché : l'écran ne sait rien de lui et ne doit rien en affirmer. Les raisons qui disent déjà
« demandez un nouveau code » affirment toutes quelque chose du code :

| Raison existante | Ce que son texte affirme | Cas où ce serait faux |
|---|---|---|
| `expire` | « Ce code a expiré » | code encore bon, demandé depuis un autre appareil |
| `annule` | « Ce code n'est plus valable » | même cas ; ou code mal recopié, qui n'a jamais existé |
| `brule`, `deja-utilise` | trop de tentatives, a déjà servi | presque toujours |

`mauvais-appareil` affirme que le code vient d'un autre appareil, ce qu'on ignore, et donne un autre geste.
Le texte retenu ne parle que de ce qui est constaté ici : « Ce code ne peut pas être reconnu sur cet
appareil : demandez un nouveau code. » Il reprend la forme des refus voisins (constat, deux-points, geste).

*Alternative écartée — « Cette page est restée ouverte trop longtemps ».* C'est la cause la plus fréquente,
pas la seule : un identifiant effacé ou bloqué par le navigateur donne le même état.

**D2 — La raison neuve vit avec les textes, pas dans le noyau.** La table des refus gagne la clé
`sans-appareil`, sous un type d'affichage qui étend `RaisonRefus`. `RaisonRefus` ne change pas : elle dit
pourquoi un code cherché est refusé, et `rendreVerdict` ne pourrait jamais rendre cette raison. L'ajouter
au noyau l'offrirait aussi à l'écran « Adresse e-mail », qui ne la rencontre jamais.

**D3 — Le refus ne révèle rien.** Il dépend d'une seule chose : le navigateur a-t-il envoyé un identifiant
non vide ? Qui soumet le sait déjà, puisque c'est lui qui l'envoie. Aucune lecture de `codes_connexion` ni
d'`adresses_autorisees` ne précède ce refus : ni l'adresse autorisée, ni l'existence d'un code, ni son état
ne peuvent changer le corps, les champs d'en-tête ou le moment de la réponse. C'était déjà la branche
prise ; seul son texte change. Le seuil par origine se juge toujours avant (ADR-0028) et compte ces
soumissions comme les autres ; au-delà, l'écran ne montre que l'annonce du seuil. Le plancher de délai
garde sa portée.

**D4 — Un identifiant vide est absent.** La route le traite déjà ainsi ; un test le garde.

**Conformité.** ADR-0001 : le code reste lié au navigateur demandeur. ADR-0007 : la route garde l'import du
garde de session. ADR-0028 : inchangé. Invariant `I1` : le type d'affichage vit dans `src/admin/`, qui
importait déjà le noyau. FR-117 : aucun terme de développeur. Aucun ADR accepté ni invariant ne s'y oppose.
Aucune décision structurante : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.routes`, `colibri-cms.worker.admin`.

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Un code encore bon, demandé depuis un autre appareil, est saisi ici sans identifiant : l'écran ne dit pas
  de revenir sur cet appareil] → l'écran ne peut pas le savoir, et un nouveau code demandé ici ouvre la
  session, sans annuler celui de l'autre appareil.
- [Un navigateur qui refuse tout identifiant reverra ce refus après une nouvelle demande] → la connexion y
  est impossible par construction (FR-120) ; hors de ce change.

## Migration Plan

Aucune migration. Retour arrière : revenir à la version précédente.

## Open Questions

Aucune. Dire de demander un nouveau code a été arbitré en amont.
