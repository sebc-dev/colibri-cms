# 04 — L'écran « Aide » dit comment retrouver son administration, sans rien porter de l'instance

**Bloqué par :** 03
**Vérif :** tdd
**Fichiers :** `src/admin/EcranAide.astro`, `src/admin/textes.ts`, `tests/integration/ecran-aide-contenu.test.ts`, `docs/cahier-de-test.md`

## Ce que ça livre

L'écran « Aide » de l'administration existe et dit comment publier. Il lui manque ce dont l'éditrice
a besoin le jour où quelque chose ne va pas. Ce ticket ajoute ses trois autres parties, dans cet
ordre après « Mettre votre site à jour » :

2. **« Si une publication n'aboutit pas »** — ses corrections restent en place ; elle prévient la
   personne qui s'occupe de son site.
3. **« Si vous ne recevez plus vos codes »** — elle peut entrer par son code de secours, puis
   remplacer son adresse depuis l'écran « Adresse e-mail ». Un lien vers « Code de secours » et un
   lien vers « Adresse e-mail ».
4. **« Le dossier de votre site »** — un dossier lui a été remis avec son site ; elle le remet à la
   personne qui s'occupe de son site ; il ne contient aucun code.

Il fixe aussi les limites de l'écran : le même texte sur toutes les instances d'une même version,
aucune donnée de l'instance, aucun terme de développeur, aucune procédure destinée à un tiers. Et
l'écran se lit sur un téléphone.

## Décisions à respecter

- L'écran ne lit ni la base ni `instance.json` : il ne peut rien montrer de l'instance. Un test le
  vérifie sur l'adresse autorisée semée par le test, et en demandant l'écran sur deux bases à
  l'adresse autorisée différente.
- Aucun terme de développeur : ni « déploiement », ni « dépôt », ni « build », ni « base », ni
  « clé », ni « commit », ni « branche ». La liste est écrite dans le test. L'écran ne nomme pas
  l'intégrateur : il dit « la personne qui s'occupe de votre site ».
- L'écran ne porte aucune commande, et aucune des procédures de redéploiement, de reconstruction ou
  de réétablissement : elles s'adressent à un tiers et vivent dans le dossier d'instance.
- Lecture seule : aucun bouton, aucun champ, aucune marque d'état, aucun message d'erreur propre à
  l'écran. Les liens disent leur destination (« Code de secours », « Adresse e-mail », « Retour aux
  réglages ») et mesurent au moins 44 px de haut. Les titres suivent un ordre de niveaux continu.
- Aucun composant neuf, aucune directive `client:*` : l'écran reste une page rendue par le serveur.
- **La tenue à 360 px ne se voit pas dans les tests du serveur.** Elle se juge au navigateur : ce
  ticket ajoute ses cas au cahier de recette (`docs/cahier-de-test.md`, un paragraphe pour ce
  ticket), et le critère reste non coché jusqu'à la recette.
- Les étapes de publication déjà en place ne changent pas : un test les garde identiques à celles
  du dossier d'instance.
- Références : invariants `I4`, `I6`, `I8`, `I19` de `docs/architecture.md` ;
  `docs/design-system.md`.

## Hors périmètre

- La route, le garde de session, le lien depuis Réglages et la procédure de publication : déjà
  livrés par le ticket 03.
- Toute donnée de l'instance (adresse, nom de compte, lieu de rangement) dans l'administration.
- Une aide par écran, une recherche, une aide que l'éditrice pourrait modifier.

## Critères

- [ ] L'écran « Aide » dit à l'éditrice qu'elle peut entrer par son code de secours, puis remplacer son adresse depuis l'écran « Adresse e-mail »   (SC-04a)
- [ ] L'écran « Aide » dit que ses corrections restent en place quand une publication n'aboutit pas, et qu'elle prévient la personne qui s'occupe de son site   (SC-04b)
- [ ] L'écran « Aide » dit qu'un dossier lui a été remis avec son site, et qu'elle le remet à la personne qui s'occupe de son site   (SC-04c)
- [ ] Demandé sur deux instances de la même version, à l'adresse autorisée différente, l'écran « Aide » porte le même texte   (SC-04d)
- [ ] Avec une session ouverte, la réponse de l'écran « Aide » ne porte pas l'adresse autorisée de l'instance   (SC-04e)
- [ ] Le contrôle du produit ne trouve aucun terme de développeur dans le texte de l'écran « Aide »   (SC-04f)
- [ ] Le contrôle du produit ne trouve dans le texte de l'écran « Aide » aucune commande, ni les procédures de redéploiement, de reconstruction ou de réétablissement   (SC-04g)
- [ ] À 360 px de large, le texte de l'écran « Aide » tient sur une colonne, sans défilement horizontal, et chaque lien mesure au moins 44 px de haut   (SC-04h)
