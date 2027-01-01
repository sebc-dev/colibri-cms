# 03 — L'écran « Aide » s'ouvre depuis Réglages et dit comment publier, comme le dossier

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `src/pages/admin/aide.astro`, `src/admin/EcranAide.astro`, `src/admin/textes.ts`, `src/pages/admin/reglages.astro`, `docs/dossier-d-instance/publication.md`, `tests/integration/ecran-aide.test.ts`, `tests/unit/dossier-d-instance-publication.test.ts`

## Ce que ça livre

L'éditrice n'a aujourd'hui aucun endroit, dans son administration, qui lui redise comment mettre son
site à jour. Et le dossier d'instance, remis au client, n'a pas de procédure de publication. Ce
ticket livre les deux, avec un seul texte.

- **Un lien « Aide »** s'ajoute en bas de l'écran Réglages, après « Code de secours » et « Adresse
  e-mail », de la même forme qu'eux. Le menu des cinq rubriques ne change pas.
- **L'écran « Aide »** s'ouvre derrière la session : sans session, le visiteur est renvoyé vers la
  connexion, comme pour tout écran de l'administration. Tout son texte est dans la réponse du
  serveur ; il n'attend aucun script.
- **Sa première partie, « Mettre votre site à jour »**, donne la procédure de publication : corriger
  une page, regarder l'aperçu, publier, constater que le site public est à jour. Au plus six étapes,
  une phrase chacune.
- **Le dossier d'instance reçoit la même procédure**, dans sa partie « publication ». Elle est
  écrite avec les mots de l'éditrice. Elle dit aussi quoi faire quand la publication n'aboutit pas :
  les corrections restent en place, et le lecteur est renvoyé à la procédure « Remettre le site en
  ligne » du dossier.

## Décisions à respecter

- **Le texte de référence est celui de l'écran.** La partie « publication » du dossier en est la
  copie en Markdown. Un test compare les deux, texte visible contre texte visible, normalisés, et
  échoue s'ils divergent.
- **La comparaison porte sur les étapes numérotées de la publication, et sur elles seules**
  (arbitrage du 2026-12-26). Le paragraphe « si la publication n'aboutit pas » n'est pas comparé :
  celui du dossier renvoie à une procédure du tiers, que l'écran ne porte pas.
- **Le dossier désigne la procédure de redéploiement par son titre, « Remettre le site en ligne »**,
  jamais par un terme de développeur : « déploiement » en est un. Ce titre est celui que porte la
  procédure dans le dossier.
- Aucun terme de développeur dans l'écran ni dans la partie « publication » du dossier : ni
  « déploiement », ni « dépôt », ni « build », ni « base », ni « clé », ni « commit », ni
  « branche ». La liste des termes est écrite dans le test. Le texte dit « la personne qui s'occupe
  de votre site », comme le message d'échec de la publication.
- L'écran est une page statique : route derrière le garde de session, gabarit sous `src/admin/`
  sans directive `client:*`, sans lecture de la base ni d'`instance.json`. Son texte est écrit dans
  le gabarit, en HTML simple. Le Markdown du dossier n'est pas rendu dans l'administration.
- L'écran réemploie le cadre de l'administration et les styles de texte en place
  (`docs/design-system.md`), sans composant neuf. Titre de l'écran : « Aide ». Un lien « Retour aux
  réglages ». Les titres suivent un ordre de niveaux continu.
- Le modèle de dossier ne nomme pas l'intégrateur et ne porte aucune valeur d'identifiant : les deux
  contrôles posés par le ticket 01 lisent aussi la partie « publication ».
- L'écran est demandé par `SELF.fetch`, avec et sans session, sur la base locale. Les tests existants
  de l'écran Réglages ne sont pas modifiés : le lien se vérifie dans un test neuf.
- Références : invariants `I4`, `I5`, `I6`, `I8`, `I19` de `docs/architecture.md` ; ADR-0006.

## Hors périmètre

- Les trois autres parties de l'écran (publication qui n'aboutit pas, codes non reçus, dossier du
  site) et ses limites de contenu : ticket 04.
- Une sixième rubrique dans le menu, une aide hors session, une aide par écran, une recherche, une
  aide que l'éditrice pourrait modifier.
- Toute donnée de l'instance dans l'administration.
- Les procédures de redéploiement, de reconstruction et de réétablissement : elles s'adressent à un
  tiers et ne vont pas dans l'écran.

## Critères

- [x] L'écran Réglages porte un lien « Aide » qui ouvre l'écran « Aide »   (SC-03a)
- [x] Un visiteur sans session qui demande l'écran « Aide » est renvoyé vers la connexion   (SC-03b)
- [x] Avec une session ouverte, la réponse du serveur porte déjà tout le texte de l'aide, sans attendre un script   (SC-03c)
- [x] Les étapes de publication de l'écran « Aide » et celles du modèle de dossier sont identiques   (SC-03d)
- [x] La procédure de publication du dossier donne, dans l'ordre, la correction d'une page, son aperçu, la publication et le constat que le site public est à jour   (SC-03e)
- [x] Le contrôle du produit ne trouve aucun terme de développeur dans la procédure de publication du dossier   (SC-03f)
- [x] La procédure de publication du dossier dit que les corrections restent en place quand la publication n'aboutit pas, et renvoie à la procédure « Remettre le site en ligne »   (SC-03g)
