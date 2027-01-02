## Why

L'administration n'offre aucun geste pour en sortir. Une session ouverte sur un ordinateur partagé y reste
jusqu'à sept jours sans usage, et l'éditrice ne peut rien y faire. Constaté pendant l'épreuve de passation
du change 025 (issue #518) : il a fallu une fenêtre privée pour retrouver l'écran de connexion.

Ce change complète la story « 001 — Connexion de l'éditrice par code » (Epic A, livrée). Aucun FR de
`docs/vision.md` ne porte ce geste : le cadrage 1.x l'avait signalé comme un trou, sans l'exclure. Il
prolonge FR-118 (fermer les sessions) et respecte FR-117 (aucun terme de développeur). La décision de
l'offrir a été prise par l'humain.

## What Changes

- **Un geste « Se déconnecter »** paraît dans le cadre de l'administration, après les rubriques, dans la
  barre latérale comme dans le tiroir du téléphone.
- **Il ferme la session de ce navigateur**, pour de bon : la session cesse d'exister, l'ancien témoin de
  session ne rouvre rien, et l'écran de connexion s'affiche.
- **Les autres sessions restent ouvertes.**
- **Aucun écran gardé n'est conservé par le navigateur** : après la déconnexion, « Précédent » mène à l'écran
  de connexion, pas aux coordonnées des visiteurs.
- **Un échec se dit** : si la session n'a pas pu être fermée, un écran simple le dit et offre de recommencer.
- **Le dossier d'instance** dit en une phrase comment se déconnecter.

Hors périmètre : constater ou fermer une session ouverte ailleurs, que l'ADR-0001 exclut ; les durées de
session ; l'écran « Aide », dont les quatre parties sont fixées par sa spec ; l'aperçu, qui montre la page
telle qu'elle sera publiée ; l'écran qui remet un nouveau code de secours après une entrée par ce code.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `connexion-par-code` : l'éditrice peut fermer sa session ; l'exigence sur la fin de session automatique
  cite ce geste parmi ce qui ferme une session.

## Impact

- **Code** : une route neuve, `src/pages/admin/deconnexion.astro` ; l'adaptateur de session
  `src/platform/session/index.ts` ; le middleware des en-têtes `src/platform/entetes/middleware.ts` ; le cadre `src/admin/GabaritCadre.astro` et un composant neuf ;
  `src/admin/textes.ts`.
- **Tests** : trois fichiers neufs sous `tests/integration/` ; un cas ajouté au test de la partie « Publier » du
  dossier.
- **Documents** : `docs/dossier-d-instance/publication.md` ; `docs/cahier-de-test.md`, une section neuve.
- **Base, dépendances, configuration** : aucun changement.
- **Éditrice** : un geste de plus dans le cadre, sur chaque écran.
