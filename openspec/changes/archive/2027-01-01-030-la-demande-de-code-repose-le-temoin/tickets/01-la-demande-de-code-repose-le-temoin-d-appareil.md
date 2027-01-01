# 01 — La demande de code repose le témoin d'appareil

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/pages/admin/connexion.astro`, `tests/integration/demande-sans-temoin-d-appareil.test.ts`, `tests/integration/branches-indiscernables.test.ts`, `tests/integration/plafond-horaire.test.ts`, `docs/cahier-de-test.md`

## Ce que ça livre

L'éditrice qui demande un code depuis une page de connexion restée ouverte plus de quinze minutes le
reçoit, et il ouvre sa session (FR-001). Avant ce ticket, rien ne partait et rien ne le lui disait
(issue #511).

**État du code.** L'écran pose le témoin d'appareil (`identifiant-appareil`) à l'affichage seulement,
s'il manque. Une adresse soumise sans lui n'est pas traitée du tout.

**Décision arbitrée par l'humain.** Reposer le témoin et traiter la demande, plutôt que de dire à
l'éditrice de recommencer.

**Ce que ce ticket livre :**

- Sur une soumission d'adresse traitée, la réponse pose le témoin avant toute lecture de l'adresse :
  une valeur neuve s'il manquait, la même valeur pour une durée entière sinon. La demande est traitée
  avec lui.
- La pose ne dépend ni de l'adresse, ni du plafond, ni d'une erreur de la base (FR-008).
- Le commentaire d'en-tête de la route dit la nouvelle règle et pourquoi l'ancienne raison est tombée.
- Le cahier de recette dit, à CT-2.6, que la valeur du témoin est propre à chaque appareil.

**Dérogation de test déclarée.** Trois tests existants comparent tous les champs d'en-tête de deux
demandes faites depuis deux appareils : ils supposent qu'une demande ne pose aucun témoin. Ils soumettent
désormais les deux demandes depuis le même appareil, sans qu'aucune assertion ne change :
`branches-indiscernables.test.ts` (une expédition qui échoue ; aucune adresse autorisée enregistrée) et
`plafond-horaire.test.ts` (écran du plafond identique).

**Hors périmètre.** La pose à l'affichage. Les soumissions refusées par le seuil ou par une panne du
comptage. La saisie d'un code sans témoin. Les textes de l'écran. L'écran du code de secours.

## Critères

- [x] Quand l'adresse autorisée est soumise sans témoin d'appareil, la réponse en pose un neuf qui dure au moins autant qu'un code ; un code est écrit, lié à ce témoin, et son expédition est demandée   (SC-01a)
- [x] Quand le code reçu après une demande sans témoin est recopié avec le témoin posé par la réponse, une session s'ouvre   (SC-01b)
- [x] Quand l'adresse autorisée, puis une adresse quelconque, sont soumises sans témoin, les deux réponses ont le même corps et les mêmes champs d'en-tête, attributs du témoin compris, hors sa valeur, et attendent le délai plancher ; l'adresse quelconque ne fait ni écrire de code ni demander d'expédition   (SC-01c)
- [x] Quand une adresse, autorisée ou non, est soumise avec un témoin, la réponse repose le même témoin pour une durée entière   (SC-01d)
- [x] Quand le plafond est atteint et qu'une adresse, autorisée ou non, est soumise sans témoin, l'écran annonce le plafond et la réponse pose un témoin, identiquement pour les deux   (SC-01e)
- [x] Quand une adresse est soumise sans témoin au-delà du seuil de son origine ou pendant une panne du comptage, la réponse ne pose aucun témoin et aucun code n'est écrit   (SC-01f)
- [x] Quand un code valide est soumis sans témoin, aucune session ne s'ouvre, le code n'est pas consommé et la réponse ne pose aucun témoin   (SC-01g)
