# 01 — Le refus d'un code sans appareil dit le bon geste

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/admin/textes.ts`, `src/pages/admin/connexion.astro`, `tests/integration/refus-de-code-sans-temoin.test.ts`, `docs/cahier-de-test.md`

## Ce que ça livre

L'éditrice qui saisit un code alors que son navigateur a perdu son témoin d'appareil lit qu'il faut
demander un nouveau code. Avant ce ticket, l'écran l'invitait à retaper, ce qui ne pouvait pas aboutir
(issue #518, troisième point).

**État du code.** Sans témoin (`identifiant-appareil`), la route ne cherche pas le code et affiche le texte
d'un code inconnu.

**Décision arbitrée en amont.** Le refus dit de demander un nouveau code.

**Ce que ce ticket livre :**

- Un refus de plus dans la table des refus de connexion : « Ce code ne peut pas être reconnu sur cet
  appareil : demandez un nouveau code. » Aucun texte existant n'est vrai dans tous les cas (design, D1).
- La route l'affiche quand le témoin manque ou est vide. Elle ne lit toujours rien du code ni de l'adresse.

**Hors périmètre.** Les autres refus. La pose du témoin. Le seuil, le plafond, le délai plancher. Les écrans
« Adresse e-mail » et du code de secours.

## Critères

- [x] Quand un code est soumis sans témoin d'appareil, ou avec un témoin vide, l'écran dit de demander un nouveau code, et ne dit ni de retaper ni de revenir sur un autre appareil   (SC-01a)
- [x] Quand un code valide demandé depuis un autre appareil, puis un code qui n'existe pas, sont soumis sans témoin, les deux réponses ont le même statut, le même corps et les mêmes champs d'en-tête   (SC-01b)
- [x] Quand un code inconnu est soumis avec un témoin, l'écran invite toujours à retaper, avec le même texte qu'avant   (SC-01c)
- [x] Quand un code valide est soumis sans témoin ou avec un témoin vide, aucune session ne s'ouvre, le code n'est pas consommé et la réponse ne pose aucun témoin   (SC-01d)
- [x] Le texte de ce refus ne porte aucun terme de développeur   (SC-01e)
