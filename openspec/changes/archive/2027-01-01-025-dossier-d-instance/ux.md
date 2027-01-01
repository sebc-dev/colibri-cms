# UX — Dossier d'instance · écran « Aide »

Seul l'écran « Aide » touche l'interface. Le dossier d'instance est un document hors de
l'administration ; sa mise en forme n'appartient pas à ce change.

## Canvas

Aucun canvas n'a été produit pour ce change. L'écran est une page de texte : il réemploie le cadre
de l'administration et les styles de texte déjà en place (`docs/design-system.md`), sans composant
neuf. Si l'humain veut une maquette avant le ticket, elle se produit avec le skill
`colibri-cms-design`.

## Écrans & états

**Réglages** (existant) — un troisième lien en bas de l'écran, après « Code de secours » et
« Adresse e-mail » : « Aide ». Même forme que les deux autres liens.

**Aide** (neuf) — un seul état, lecture seule.

- Titre de l'écran : « Aide ».
- Quatre parties, chacune sous son titre, dans cet ordre :
  1. « Mettre votre site à jour » — la procédure de publication : corriger une page, regarder
     l'aperçu, publier, attendre que le site soit à jour.
  2. « Si une publication n'aboutit pas » — les corrections restent en place ; prévenir la personne
     qui s'occupe du site.
  3. « Si vous ne recevez plus vos codes » — entrer par le code de secours, puis remplacer
     l'adresse ; un lien vers « Code de secours » et un lien vers « Adresse e-mail ».
  4. « Le dossier de votre site » — un dossier a été remis avec le site ; il se remet à la personne
     qui s'occupe du site ; il ne contient aucun code.
- Un lien de retour vers Réglages.
- Aucun bouton, aucun champ, aucune marque d'état, aucun message d'erreur propre à l'écran.

Sans session : renvoi vers la connexion, comme tout écran de l'administration.

## Critères d'acceptation UX

- UX1 — Depuis Réglages, l'aide s'ouvre en un geste.
- UX2 — À 360 px, le texte tient sur une colonne sans défilement horizontal ; chaque lien mesure au
  moins 44 px de haut.
- UX3 — Tout le texte est présent sans script ; l'écran n'attend rien pour s'afficher.
- UX4 — Les titres suivent un ordre de niveaux continu, lisible au lecteur d'écran ; les liens
  disent leur destination (« Code de secours », « Adresse e-mail », « Retour aux réglages »).
- UX5 — Aucun terme de développeur (FR-117) : ni « déploiement », ni « dépôt », ni « build », ni
  « base », ni « clé ». Le texte dit « la personne qui s'occupe de votre site », comme le message
  d'échec de la publication.
- UX6 — L'écran ne montre aucune donnée de l'instance : ni adresse, ni nom de compte, ni lieu.
- UX7 — La partie 1 se lit en moins d'une minute : au plus six étapes, une phrase chacune.
