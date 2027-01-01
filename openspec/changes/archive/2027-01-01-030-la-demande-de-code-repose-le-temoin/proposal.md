## Why

L'écran de connexion pose un identifiant d'appareil à l'affichage, pour quinze minutes, et ne le repose
jamais ensuite. Une demande de code envoyée depuis une page ouverte depuis plus longtemps arrive donc
sans lui. Aucun code n'est alors préparé, aucun message ne part, rien n'est écrit au journal, et l'écran
ordinaire s'affiche : l'éditrice attend un message qui ne viendra pas, et recommencer depuis le même
onglet n'y change rien. Constaté pendant l'épreuve de passation du change 025, sur le serveur de
recette (issue #511).

Ce change corrige la story « 001 — Connexion de l'éditrice par code » (Epic A, livrée) et sert FR-001
(ouvrir une session à qui a prouvé la maîtrise de l'adresse autorisée), sans rien céder de FR-008 (même
réponse pour toute adresse) ni de FR-120 (la preuve n'ouvre que sur l'appareil qui l'a demandée).

## What Changes

- **Une demande de code sans identifiant d'appareil est traitée.** L'écran en pose un nouveau dans sa
  réponse, et le code est lié à lui.
- **Une demande de code renouvelle l'identifiant déjà présent.** Il garde sa valeur et repart pour
  quinze minutes : il ne s'éteint plus avant le code qu'il vient de demander.
- **L'identifiant est posé pour toute adresse soumise**, connue ou non, plafond atteint ou non : sa
  présence dans la réponse n'apprend rien sur l'adresse.

Hors périmètre : l'affichage de l'écran, qui pose l'identifiant seulement s'il manque, comme avant ;
les soumissions refusées par le seuil par origine ou par une panne du comptage, où rien n'est posé ;
la saisie d'un code sans identifiant, refusée comme avant ; les textes de l'écran ; l'écran du code de
secours.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `connexion-par-code` : une demande de code traitée pose ou renouvelle l'identifiant d'appareil, quelle
  que soit l'adresse ; l'égalité des champs d'en-tête s'entend hors la valeur de cet identifiant.

## Impact

- **Code** : `src/pages/admin/connexion.astro`, seul.
- **Tests** : un fichier neuf sous `tests/integration/` ; trois tests existants, qui comparent les en-têtes
  de deux appareils, passent à un seul appareil.
- **Documents** : `docs/cahier-de-test.md`, l'attendu de CT-2.6.
- **Base, dépendances, configuration** : aucun changement.
- **Éditrice** : une demande faite depuis une page restée ouverte livre son code. Aucun texte ne change.
