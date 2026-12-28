# Run bloqué — l'épreuve de passation sur l'instance témoin

Portée : 025-dossier-d-instance · ticket 06
Ouvert le 2026-12-28 · branche `impl/l-epreuve-de-passation-est-jouee-sur-l-instance-temoin-06` · HEAD `e81fa54`

## Objectif
Mener le ticket 06 jusqu'à sa PR : le run `/scd-spec-dev:run 06` s'est arrêté en **`blocked-verify`**
(mode `observé`), après l'écriture de la section du cahier, avant la quality gate, la review et la PR.
L'épreuve elle-même n'avait pas été jouée : elle se joue en session avec l'humain.

## Contexte à charger
à lire      `openspec/changes/025-dossier-d-instance/tickets/06-l-epreuve-de-passation-est-jouee-sur-l-instance-temoin.md` — les cinq critères et les gestes réservés à l'humain (58 l.)
à lire      `openspec/changes/025-dossier-d-instance/proposal.md` — le change que l'épreuve clôt
à extraire  `docs/cahier-de-test.md` › `## 56.` — la section écrite par le run, restée non commitée dans l'arbre de la branche
à extraire  `docs/cahier-de-test.md` › `## 54.` — le cadre repris de l'épreuve de réversibilité
à situer    `~/projets/colibri-temoin/` — preuves de l'instance témoin ; la sortie datée de l'épreuve ira à côté

## Acquis
- Le workflow a écrit le § 56 du cahier (préalables, gestes humains, CT-56.1 à CT-56.8, tous
  « À jouer »), sans rien commiter. L'implémenteur a rendu : « docs/cahier-de-test.md | 38 +++ ;
  recherche adresse/clé : aucune correspondance ; git diff --check exit 0 ; lint exit 0 ; typecheck
  exit 0 (0 ERRORS 16 WARNINGS) ; build exit 0 ; npm test non joué (seul un document Markdown change).
  Le tableau « Bilan » n'est pas modifié (il s'arrête au § 49). »
- Le vérificateur a rendu les cinq critères non prouvés. Quatre portaient un contrôle humain ; le
  cinquième, SC-06e, n'en portait pas, et c'est lui qui a arrêté le run. Sa sortie, telle quelle :
  - SC-06a : « ÉPREUVE NON JOUÉE. Le § 56 porte « Statut : non joué au 2026-12-28 » ; CT-56.2 et
    CT-56.3 sont « À jouer ». Aucune trace d'épreuve sous /home/negus/projets/colibri-temoin.
    Préalables non tenus : `git ls-tree -r v0.3.2 | grep -c dossier-d-instance` = 0, et aucune
    étiquette distante postérieure à v0.3.2. BLOCAGE CONSTATÉ : https://lafamilletartempion.fr/
    répond 522 à 3 relevés sur 3, dont le dernier vers 11:27 UTC le 2026-12-28 ; /admin répond aussi
    522 (2 sur 2). Cause non recherchée ; le cahier ne mentionne pas cette panne. »
  - SC-06b : « ÉPREUVE NON JOUÉE : CT-56.4 est « À jouer ». Aucune modification publiée constatée ;
    le site public du témoin répond 522, donc rien n'y est visible actuellement. »
  - SC-06c : « ÉPREUVE NON JOUÉE : CT-56.5, CT-56.6 et CT-56.7 sont « À jouer ».
    https://lafamilletartempion.fr/admin répond 522. Le réétablissement exige des gestes réservés à
    l'humain (adresse de destination à ajouter et faire vérifier, code de secours à créer). »
  - SC-06d : « ÉPREUVE NON JOUÉE : CT-56.1 est « À jouer ». Aucune fiche d'instance ni dossier
    d'instance trouvé par nom sous /home/negus/projets (profondeur 5). L'inventaire
    /home/negus/projets/colibri-temoin/inventaire-2026-12-08.md existe, mais ses colonnes « au nom
    de » et « où la valeur est rangée » sont vides : il ne suffit pas à remplir la fiche. »
  - SC-06e : « CONSTATÉ NON SATISFAIT : aucune sortie de l'épreuve de passation n'existe sous
    /home/negus/projets/colibri-temoin, ni aucun fichier nommé d'après elle sous /home/negus/projets.
    Le seul fichier SORTIE trouvé est celui de l'épreuve de réversibilité (2026-12-25, ticket
    024/05), sans rapport. CT-56.8 est « À jouer ». Pas de humanCheckRequired : ce n'est pas un point
    inobservable, l'absence est constatée ; le critère ne pourra être tenu qu'après l'épreuve. »
- J'ai rejoué le relevé moi-même à 11:27 UTC : `/` et `/admin` du site témoin répondaient 522.

## Prochaine étape
J'attendais trois préalables, tous hors de ma portée (mon poste n'a plus d'accès au compte du client) :
comprendre le 522 du site témoin ; étiqueter une version du produit qui porte `docs/dossier-d-instance/`
et l'écran « Aide », puis y faire passer l'instance témoin (§ 53) ; compléter l'inventaire de livraison
pour pouvoir remplir la fiche. Ensuite j'allais jouer CT-56.1 à CT-56.8 en session avec l'humain,
reporter les verdicts au § 56, ranger la sortie datée sous `~/projets/colibri-temoin/`, puis reprendre
le run, depuis la session qui l'a lancé uniquement :

    Workflow(scriptPath: "/home/negus/orca/projects/colibri-cms/.git/implement-ticket.1618023.js",
      resumeFromRunId: "wf_4ccf500b-177",
      args: { changeDir: "openspec/changes/025-dossier-d-instance", ticket: "06", rerun: "2" })

Après un `/clear`, cette reprise n'existait plus : il fallait commiter le § 56 et les verdicts sur la
branche, puis relancer `/scd-spec-dev:run 06`, ou ouvrir la PR à la main comme pour l'épreuve du § 54.

## Écarté
- Reprise immédiate, avec ou sans jeton — tant que l'épreuve n'était pas jouée, SC-06e restait
  constaté non satisfait et le run se serait arrêté au même endroit.
- Faire jouer l'épreuve par les agents du workflow — les gestes du client sont réservés à l'humain,
  et le ticket veut l'épreuve en session avec lui.
- Chercher la cause du 522 depuis mon poste — les accès de l'intégrateur au compte du client ont été
  retirés à la livraison.

## Issue
Blocage levé autrement le 2026-12-28, sans reprise du run. L'humain a dit avoir repris le nom de
domaine de l'instance témoin pour un usage personnel : le 522 venait de là, et l'épreuve n'y était
plus jouable. Il a arbitré de la jouer sur le serveur de recette, une épreuve en local ayant été
écartée. J'ai révisé le change (proposal, design, delta de spec, plan de test, revue de sécurité) et
refait le ticket 06, renommé « L'épreuve de passation est jouée sur le serveur de recette », avec un
sixième critère. La branche de l'ancien ticket garde, non fusionnés, la section 56 écrite pour le
témoin et cette fiche dans son premier état ; la commande de reprise ci-dessus ne vaut plus.
