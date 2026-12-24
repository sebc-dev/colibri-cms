# Run bloqué — la préparation dépose la procédure (024, ticket 03)

Portée : 024-reconstruire-le-site-sans-le-cms · ticket 03
Ouvert le 2026-12-24 · branche `impl/la-preparation-depose-la-procedure-a-la-racine-du-depot-du-client-03` · HEAD `9c14ce3`

## Objectif
Faire aboutir le run du ticket 03 jusqu'à sa PR : il s'est arrêté en
`blocked-tests-touched-after-verify`, après le commit du ticket et avant la description et la PR.

## Contexte à charger
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/tickets/03-la-preparation-depose-la-procedure-a-la-racine-du-depot-du-client.md` — le ticket et ses critères SC-03a à SC-03d
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/proposal.md` — le change

## Acquis
- Le run a tout joué jusqu'au Record. Sortie du workflow, non tronquée :
  `{"status":"blocked-tests-touched-after-verify","mode":"tdd","touchedTests":["scripts/batir-site-jetable.mjs"],"leftovers":[]}`
- Le fichier signalé est le banc `scripts/batir-site-jetable.mjs`. Empreinte vérifiée par la ceinture :
  `903a0871…01fb98`. Empreinte commitée : `69e9d153…2cb8cd`.
- L'écart vient du correcteur de review, pour le finding `coverage-F-2` que le triage a retenu : le
  ticket promet que `npm run reconstruire` aboutit depuis un dépôt préparé, et rien ne le jouait. Le
  correcteur a extrait `jouerLaReconstruction(clone, dossier)` de `reconstruireDepuis` et joue la
  commande dans un clone de `procedure-a`, résultat consigné sous `procedure.reconstruire`. Il a écrit
  par un script python, sans outil d'édition : je n'ai pas pu rejouer l'annulation pour retrouver
  l'empreinte de la ceinture, à la différence du ticket 01.
- Le correcteur n'avait pas rejoué le banc. Je l'ai rejoué en entier (`node scripts/batir-site-jetable.mjs`,
  code 0) : `procedure.reconstruire` porte le code 0 et 47 fichiers, dont `index.html`,
  `contact/index.html` et `tarifs/index.html`. Les tests statiques du banc que j'ai rejoués ensuite
  passaient (2 fichiers, 56 tests).
- Le test demandé par le même finding (« depuis un dépôt préparé, npm run reconstruire aboutit ») n'a
  pas été écrit : le correcteur n'a pas le droit de toucher un test.
- Le vrai fichier de test, `tests/static/depot-du-client-statique.test.ts`, a la même empreinte
  (`db8b2811…`) à la ceinture, à la gate et au commit.

## Prochaine étape
Attendre la décision de l'humain. Si la retouche est acceptée : écrire le test manquant dans
`tests/static/depot-du-client-statique.test.ts`, le commiter seul, puis reprendre dans la session
d'origine avec une copie de `.git/implement-ticket.t03.3203483.js` où `testIntegrity` (ligne 1537)
reçoit `(args && args.verifiedTestHashes) || record.testFileHashes` :
`Workflow(scriptPath: "<copie>", resumeFromRunId: "wf_854efef1-7f8", args: { changeDir: "openspec/changes/024-reconstruire-le-site-sans-le-cms", ticket: "03", base: "impl/la-procedure-de-reconstruction-dit-chaque-geste-et-decrit-l-envoi-d-une-demande-02", oldBase: "<même branche>", verifiedTestHashes: { "tests/static/depot-du-client-statique.test.ts": "db8b2811…", "scripts/batir-site-jetable.mjs": "903a0871…" } })`.
Après un `/clear`, finir à la main : push, PR rédigée depuis `journal.jsonl`, page de relecture.

## Écarté
- Reprise nue ou avec `rerun` — le cache ressert le même arrêt.
- Accepter la retouche sans rejouer le banc — elle ajoutait un geste que personne n'avait vu aboutir.

## Issue
Fermé le 2026-12-24. L'humain a accepté la retouche du banc et demandé le test manquant. J'ai écrit
ce test, commité seul, puis repris le run avec les empreintes vérifiées : seules la description et la
PR ont tourné, et la PR #431 a été ouverte en brouillon, empilée sur le ticket 02.
