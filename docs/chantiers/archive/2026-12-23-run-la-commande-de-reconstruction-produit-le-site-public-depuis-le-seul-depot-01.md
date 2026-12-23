# Run bloqué — la commande de reconstruction (024, ticket 01)

Portée : 024-reconstruire-le-site-sans-le-cms · ticket 01
Ouvert le 2026-12-23 · branche `impl/la-commande-de-reconstruction-produit-le-site-public-depuis-le-seul-depot-01` · HEAD `188f43b`

## Objectif
Faire aboutir le run du ticket 01 jusqu'à sa PR : il s'est arrêté en
`blocked-tests-touched-after-verify`, après le commit du ticket et avant la description et la PR.

## Contexte à charger
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/tickets/01-la-commande-de-reconstruction-produit-le-site-public-depuis-le-seul-depot.md` — le ticket et ses critères SC-01a à SC-01g
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/proposal.md` — le change

## Acquis
- Le run a tout joué jusqu'au Record : tests, code, ceinture, quality gate, review, triage, correcteur.
- Sortie du workflow, non tronquée :
  `{"status":"blocked-tests-touched-after-verify","mode":"tdd","touchedTests":["scripts/batir-site-jetable.mjs"],"leftovers":[]}`
- Le fichier signalé est le banc `scripts/batir-site-jetable.mjs`, que le run compte parmi les tests.
  Empreinte vérifiée par la ceinture : `2a5120d1…75251d`. Empreinte commitée : `baf3f8ad…42f5209`.
- J'ai établi que l'écart tient à une seule édition, celle du correcteur de review pour le finding
  `change-F-2` que le triage a retenu : la reconstruction du banc tourne désormais avec un profil
  utilisateur vide (`HOME`, `XDG_*`, `USERPROFILE`, cache npm), pour qu'aucune connexion wrangler du
  poste ne soit lisible pendant la preuve de SC-01a. Annuler cette édition sur le fichier commité
  redonne exactement l'empreinte de la ceinture.
- Le vrai fichier de test, `tests/static/reconstruction-statique.test.ts`, a la même empreinte à la
  ceinture, à la gate et au commit.
- Le verifier a posé un point à constater par un humain sur SC-01g : `_astro/` contient les scripts
  navigateur des écrans d'administration, copiés comme dans la construction ordinaire.

## Prochaine étape
Attendre la décision de l'humain sur la légitimité de la retouche du banc. Si elle est acceptée :
dans une copie de `.git/implement-ticket.1492187.js`, passer
`(args && args.verifiedTestHashes) || record.testFileHashes` au contrôle `testIntegrity` (ligne 1537),
puis reprendre dans la session d'origine, seule capable de le faire :
`Workflow(scriptPath: "<copie>", resumeFromRunId: "wf_9d8d7a1a-3b4", args: { changeDir: "openspec/changes/024-reconstruire-le-site-sans-le-cms", ticket: "01", verifiedTestHashes: { "tests/static/reconstruction-statique.test.ts": "fcbb6f05…", "scripts/batir-site-jetable.mjs": "2a5120d1…" } })`.
Seules la description et la PR tournent. Après un `/clear`, finir à la main : push, PR rédigée depuis
`journal.jsonl` du run, page de relecture par `/scd-spec-dev:review-page`.

## Écarté
- Reprise nue ou avec `rerun` — le cache ressert le même arrêt, ou rejoue la ceinture sur un banc
  déjà retouché sans rien prouver de plus.
- Annuler la retouche du correcteur — elle renforce la preuve de SC-01a, le triage l'a vérifiée.

## Issue
Fermé le 2026-12-23. L'humain a accepté la retouche du banc. J'ai repris le run avec les empreintes
vérifiées : seules la description et la PR ont tourné, et la PR #429 a été ouverte. Le point à
constater sur SC-01g (`_astro/`) restait à trancher en relecture de cette PR.
