# Run bloqué du ticket 01 — la clé de la personne qui livre

Portée : 022-durcissement-outil-de-livraison · ticket 01
Ouvert le 2026-12-09 · branche `impl/la-cle-de-la-personne-qui-livre-n-est-confiee-a-aucune-commande-01` · HEAD `ad3954b`

## Objectif
Mener le ticket 01 jusqu'à sa PR. Le run `/scd-spec-dev:run 01` s'est arrêté en `blocked-verify`
(mode `tdd`) : la ceinture a jugé non additive la retouche d'un test existant, et a laissé
l'arbitrage à l'humain.

## Contexte à charger
à lire      `openspec/changes/022-durcissement-outil-de-livraison/tickets/01-la-cle-de-la-personne-qui-livre-n-est-confiee-a-aucune-commande.md` — le contrat, dont la « Dérogation déclarée » (84 l.)
à lire      `openspec/changes/022-durcissement-outil-de-livraison/design.md` — le change (145 l.)

## Acquis
- Le workflow avait écrit les tests (rouge constaté pour la bonne raison), puis le code, puis
  rejoué la suite au vert. Rien n'a été commité : six fichiers sont restés modifiés dans l'arbre
  de la branche (`scripts/livraison.mjs`, `scripts/batir-site-jetable.mjs`, `docs/livraison.md`,
  et trois fichiers de test). Ni quality gate, ni review, ni PR n'ont été joués.
- Les cinq critères SC-01a à SC-01e avaient été rendus prouvés par le verifier. Le blocage venait
  de la seule ceinture.
- Sortie de la ceinture, telle que rendue :

  > tests/unit/inventaire-de-livraison.test.ts, bloc « le geste inventaire — la clé d'accès de
  > l'intégrateur (change 021…) », lignes ~635-637 : RETIRÉES `expect("CLOUDFLARE_API_TOKEN" in
  > c.env, `${c.commande} retire la clé`).toBe(true)` et `expect(c.env.CLOUDFLARE_API_TOKEN,
  > ...).toBeUndefined()` ; REMPLACÉES par `const recu = composer({ CLOUDFLARE_API_TOKEN: CLE,
  > PATH: "/usr/bin" }, c.env); expect("CLOUDFLARE_API_TOKEN" in recu).toBe(false);
  > expect(Object.values(recu)).not.toContain(CLE)`. C'est la dérogation déclarée au BRIEF (D1).
  > Mais la nouvelle assertion juge l'env passé par le geste à travers environnementDeLaCommande,
  > qui retire la clé dans tous les cas : elle passerait quel que soit l'env passé par le geste.
  > Elle est donc plus faible vis-à-vis du geste que l'ancienne, même si la composition elle-même
  > est testée par ailleurs. Au doute : non additif, à arbitrer par l'humain (dérogation légitime
  > ou pas).

  `testsDiffEmpty: false`, `testsDiffAdditiveOnly: false`, `addedNeutralizers: []`, `failed: 0`.
  Le verifier a posé la même réserve sur SC-01c : la preuve « sans clé » passe par la composition.

## Prochaine étape
Faire trancher l'humain : la retouche du test existant est-elle la dérogation voulue, ou
faut-il une assertion qui juge encore ce que le geste passe lui-même ?
- Dérogation acceptée telle quelle : commiter **seule** la retouche de
  `tests/unit/inventaire-de-livraison.test.ts`, puis reprendre dans la session qui a lancé le run :
  `Workflow(scriptPath: "/home/negus/projets/colibri-cms/.git/implement-ticket.4004130.js", resumeFromRunId: "wf_7e2687da-5fc", args: { changeDir: "openspec/changes/022-durcissement-outil-de-livraison", ticket: "01", rerun: "2" })`
- Assertion à renforcer : le sens du test change, la validation en cache ne vaut plus. Corriger,
  commiter, puis relancer `/scd-spec-dev:run 01` au lieu de reprendre.
- Après un `/clear`, la reprise n'existe plus : relancer `/scd-spec-dev:run 01`, arbre propre.

## Écarté
- Forcer le vert en reprenant sans arbitrage — le doute de la ceinture porte sur le fond.
- Rétablir l'ancienne assertion — le ticket dit que ces entrées disparaissent des appels.

## Issue
L'humain a accepté la retouche du test SC-03a telle quelle, comme dérogation déclarée au ticket
(commit `ad7d38b`, la retouche seule). La reprise du run avec `rerun: "2"` a abouti : PR #405. La
review avait retenu `coverage-F-1` (le banc ne lisait pas l'historique sous faux git) sans que le
run puisse l'appliquer, un test étant à modifier ; il a été ajouté à la main (commits `7ce7e15` et
`0054862`), panne volontaire à l'appui. Fermé le 2026-12-10.
