# 01 — L'éditrice peut se déconnecter

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/pages/admin/deconnexion.astro`, `src/platform/session/index.ts`, `src/platform/entetes/middleware.ts`, `src/admin/BoutonDeconnexion.astro`, `src/admin/classes-menu.ts`, `src/admin/MenuRubriques.astro`, `src/admin/GabaritCadre.astro`, `src/admin/textes.ts`, `src/core/auth/regles.ts`, `tests/integration/se-deconnecter.test.ts`, `tests/integration/ecrans-gardes-sans-cache.test.ts`, `tests/integration/session-apres-panne.test.ts`, `tests/unit/dossier-d-instance-publication.test.ts`, `docs/dossier-d-instance/publication.md`, `docs/cahier-de-test.md`

## Ce que ça livre

L'éditrice ferme elle-même sa session, depuis n'importe quel écran de l'administration. Avant ce ticket,
une session ouverte sur un ordinateur partagé y restait jusqu'à sept jours (issue #518).

**État du code.** Rien ne supprime la session courante : elle s'éteint par l'âge, ou parce qu'une autre
session crée un code de secours ou remplace l'adresse autorisée.

**Décision arbitrée par l'humain.** Offrir le geste, sous la forme d'un formulaire envoyé par POST, qui ne
ferme que la session de ce navigateur.

**Ce que ce ticket livre :**

- Une route `/admin/deconnexion`, où seul un POST agit : elle supprime la ligne de session du jeton présenté,
  efface le cookie et renvoie vers `/admin/connexion`.
- L'effacement du cookie, dérivé de sa pose dans l'adaptateur de session (`I13`).
- Le geste « Se déconnecter » dans le cadre, après les rubriques, dans la barre et dans le tiroir.
- `Cache-Control: no-store` sur tout écran de l'administration, posé par le middleware.
- Un écran qui dit l'échec et offre de recommencer, quand la base ne permet pas de fermer la session.
- Une phrase dans la partie « Publier » du dossier d'instance.
- Une section de recette pour le constat visuel.

**Hors périmètre.** Les sessions ouvertes ailleurs (ADR-0001). Les durées de session. L'écran « Aide ».
L'aperçu et l'écran qui remet un nouveau code de secours, hors du cadre.

## Critères

- [x] Quand l'éditrice, en session, se déconnecte, la ligne de sa session n'est plus en base et la réponse renvoie vers l'écran de connexion   (SC-01a)
- [x] Quand l'éditrice, en session, se déconnecte, la réponse efface le cookie de session avec les attributs de sa pose   (SC-01b)
- [x] Quand le cookie d'une session fermée par ce geste est rejoué, un écran gardé renvoie vers la connexion et une écriture est refusée   (SC-01c)
- [x] Quand deux sessions sont ouvertes et que l'une est fermée par ce geste, l'autre donne toujours accès   (SC-01d)
- [x] Quand le geste est envoyé sans session ou avec une session expirée, la réponse renvoie vers la connexion, sans erreur   (SC-01e)
- [x] Quand l'adresse du geste est demandée par GET, la session reste ouverte et le cookie n'est pas effacé   (SC-01f)
- [x] Quand le geste est envoyé depuis un autre site, il est refusé et la session reste ouverte   (SC-01g)
- [x] Quand un écran est servi dans le cadre, la barre et le tiroir portent chacun « Se déconnecter » après les rubriques, dans un formulaire POST présent sans script   (SC-01h)
- [x] Quand l'écran de connexion ou celui du code de secours est affiché, il ne porte pas le geste   (SC-01i)
- [x] Quand l'éditrice lit « Ouvrir votre administration » dans le dossier d'instance, le texte nomme le geste par son libellé   (SC-01j)
- [ ] Quand le tiroir est ouvert à 360 px, le geste est visible sous les rubriques et mesure au moins 44 px de haut ; barre repliée, son icône reste et son libellé paraît au survol et au clavier   (SC-01k)
- [x] Quand un écran gardé est servi, sa réponse interdit au navigateur de le conserver, pour chaque écran gardé des sources ; les octets d'une image gardent leur politique de cache   (SC-01l)
- [x] Quand la base est injoignable au premier accès puis répond de nouveau, la session se lit et se ferme   (SC-01m)
- [x] Quand la base ne permet pas de fermer la session, un écran le dit et offre de recommencer, le cookie n'est pas effacé, et le geste refait aboutit   (SC-01n)

SC-01l à SC-01n ont été ajoutés à la relecture de la PR.

SC-01k reste à constater à l'œil sur le serveur de recette : `docs/cahier-de-test.md`, § 57.
