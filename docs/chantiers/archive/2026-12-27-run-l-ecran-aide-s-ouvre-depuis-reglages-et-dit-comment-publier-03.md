# Run bloqué — l'écran « Aide » et le lien posé sur Réglages

Portée : 025-dossier-d-instance · ticket 03
Ouvert le 2026-12-27 · branche `impl/l-ecran-aide-s-ouvre-depuis-reglages-et-dit-comment-publier-03` · HEAD `102b482`

## Objectif
Mener le ticket 03 jusqu'à sa PR : le run `/scd-spec-dev:run 03` s'est arrêté en **`blocked-red`**
(mode `tdd`), après l'écriture des tests et du code, avant la vérification, la review et la PR.

## Contexte à charger
à lire      `openspec/changes/025-dossier-d-instance/tickets/03-l-ecran-aide-s-ouvre-depuis-reglages-et-dit-comment-publier.md` — le contrat, dont la décision « les tests existants de l'écran Réglages ne sont pas modifiés »
à lire      `openspec/changes/025-dossier-d-instance/design.md` § lien en bas de l'écran Réglages — ce que le change a décidé
à lire      `tests/integration/ecran-reglages.test.ts` l. 208-213 — le test `SC-04c` qui a arrêté le run

## Acquis
- Le workflow a écrit, sans rien commiter, les deux tests du ticket (indexés) et le code des cinq
  fichiers prévus par le ticket. Ce travail est resté dans l'arbre de la branche.
- L'implémenteur a rendu la sortie suivante, telle quelle :
  « Test Files 1 failed | 217 passed (218) ; Tests 1 failed | 1954 passed (1955). Seul échec :
  tests/integration/ecran-reglages.test.ts > SC-04c, ligne 211, expect(liens).toHaveLength(2)
  reçoit 3 (le lien « Aide » demandé par le ticket). Tests du ticket et du dossier rejoués seuls :
  5 fichiers, 21 passed. typecheck (0 errors, 16 warnings), build, lint, analyse, lint:boundaries :
  exit 0. »
- La cause relevée : `SC-04c`, écrit par un ticket antérieur, exigeait exactement deux liens dans le
  `<main>` de Réglages. `SC-03a` en demandait un troisième, « Aide », dans le même `<main>`. Les deux
  ne pouvaient pas passer ensemble, et le ticket interdisait de toucher aux tests existants.
- Le même test avait déjà été retouché de cette façon quand le lien « Adresse e-mail » était arrivé
  (commit `22cf40d`, 017/01).

## Prochaine étape
Faire trancher la retouche de `SC-04c` par l'humain, seul à pouvoir modifier un test existant :
`toHaveLength(3)`, plus `expect(liens[2]).toMatch(/href="\/admin\/aide"/)`, et le commentaire des
lignes 208-209 accordé. La commiter **seule** (`git commit -- tests/integration/ecran-reglages.test.ts`),
puis reprendre, depuis la session qui a lancé le run uniquement :

    Workflow(scriptPath: "/home/negus/orca/projects/colibri-cms/.git/implement-ticket.1549360.js",
      resumeFromRunId: "wf_e820a516-8ac",
      args: { changeDir: "openspec/changes/025-dossier-d-instance", ticket: "03",
              oldBase: "impl/la-fiche-d-instance-recense-comptes-et-rangements-et-la-livraison-remet-le-dossier-01",
              rerun: "2" })

Après un `/clear`, cette reprise n'existait plus : il fallait commiter ou remiser l'arbre, puis
relancer `/scd-spec-dev:run 03`, qui repartait de l'écriture des tests.

## Écarté
- Laisser l'implémenteur corriger `SC-04c` — un agent n'a jamais le droit de toucher un test.
- Sortir le lien « Aide » du `<main>` pour épargner `SC-04c` — le ticket le voulait « après » les
  deux liens existants et « de la même forme qu'eux », et le test neuf `SC-03a` le cherchait là.
- Reprise sans jeton `rerun` — le cache aurait resservi le même échec.

## Issue
Blocage levé le 2026-12-27. L'humain a arbitré la retouche de `SC-04c` et me l'a confiée : le test
attend trois liens, le dernier vers `/admin/aide` (commit `add60d3`, commité seul). Le run a été repris
avec le jeton `rerun: "2"` et s'est terminé en `done` ; la PR #450 porte le ticket. La phrase du ticket
« les tests existants de l'écran Réglages ne sont pas modifiés » n'a pas été corrigée : l'écart est
signalé dans le corps de la PR.
