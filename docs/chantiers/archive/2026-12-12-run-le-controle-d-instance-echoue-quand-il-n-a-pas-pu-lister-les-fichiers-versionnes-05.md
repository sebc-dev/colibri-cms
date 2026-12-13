# Run bloqué — le contrôle d'instance échoue quand il n'a pas pu lister les fichiers versionnés

Portée : 022-durcissement-outil-de-livraison · ticket 05
Ouvert le 2026-12-12 · branche `impl/le-controle-d-instance-echoue-quand-il-n-a-pas-pu-lister-les-fichiers-versionnes-05` · HEAD `43032d6`

## Objectif
Mener le ticket 05 jusqu'à sa PR. Le run `/scd-spec-dev:run 05` s'est arrêté en `blocked-quality`
avant la review : aucune PR n'a été ouverte, aucune case n'a été cochée.

## Contexte à charger
à lire      `openspec/changes/022-durcissement-outil-de-livraison/tickets/05-le-controle-d-instance-echoue-quand-il-n-a-pas-pu-lister-les-fichiers-versionnes.md` — le ticket
à lire      `openspec/changes/022-durcissement-outil-de-livraison/proposal.md` — le change

## Acquis
- Le run a écrit les tests puis le code, sans rien commiter : le travail était dans l'arbre de la
  branche (`scripts/livraison.mjs`, `tests/unit/controle-d-instance-depot.test.ts`,
  `tests/unit/controle-d-instance.test.ts`).
- La quality gate a rendu un seul échec bloquant, le check `analyse`, localisé dans un test neuf.
  Sa sortie :

  ```
  tests/unit/controle-d-instance-depot.test.ts 841:12 error Update this function so that its implementation is not identical to the one on line 713 sonarjs/no-identical-functions; 1 problem (1 error, 0 warnings); exit=1
  ```

- La fonction d'aide `sans` du nouveau bloc `describe` (ligne 841) répétait celle du bloc du
  ticket 02 (ligne 713). Seule sa signature différait : elle acceptait en plus `"lister"`.
- Aucun agent du run n'avait le droit de retoucher un test : la correction revenait à l'humain.

## Prochaine étape
Retirer la répétition de `sans` dans `tests/unit/controle-d-instance-depot.test.ts` sans changer
aucune assertion ni aucun cas (par exemple une seule fonction d'aide partagée par les deux blocs),
`git add` ce fichier, puis reprendre le run **dans la session qui l'a lancé** :

```
Workflow(scriptPath: "/home/negus/projets/colibri-cms/.git/implement-ticket.1623594.js",
         resumeFromRunId: "wf_1f1d4d3e-83c",
         args: { changeDir: "openspec/changes/022-durcissement-outil-de-livraison", ticket: "05", rerun: "2" })
```

Après un `/clear`, cette reprise n'existait plus : il fallait commiter le travail de la branche puis
relancer `/scd-spec-dev:run 05`, qui repartait du début.

## Écarté
- Reprise sans jeton `rerun` — le cache aurait resservi le même échec à l'identique.
- Désactiver la règle par un commentaire `eslint-disable` — c'est une échappatoire, refusée par le projet.

## Issue
L'humain a confié la retouche du test : la fonction d'aide `sans` est passée au niveau du fichier,
partagée par les deux blocs, sans changer d'assertion ni de cas. La reprise du run avec
`rerun: "2"` a abouti : PR #408 (commit `80ee36c`). La review n'a retenu aucun finding (6 rejetés).
Fermé le 2026-12-12.
