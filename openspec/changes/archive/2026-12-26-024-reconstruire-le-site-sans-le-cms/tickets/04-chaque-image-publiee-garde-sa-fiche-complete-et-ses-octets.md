# 04 — Chaque image publiée garde sa fiche complète et ses octets

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `tests/unit/fiches-d-images.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `scripts/batir-site-jetable.mjs`

## Ce que ça livre

Pour rebâtir un site sans l'administration, un tiers doit trouver dans le dépôt du client de quoi
décrire chaque image : qui elle est, d'où elle vient, sa taille, et le texte qui la décrit à un
visiteur qui ne la voit pas (FR-108). Le produit le fait déjà, mais aucun contrôle ne le garde : un
changement futur pourrait retirer un de ces renseignements sans que rien ne le signale.

Après ce ticket, deux contrôles du produit échouent si une fiche d'image perd un renseignement, ou
si une image publiée n'a pas ses octets sur la branche des images.

**Ce que ce ticket livre :**

- Un test lit les fiches d'images du contenu de départ du produit : chacune porte une identité, un
  nom d'origine, une largeur, une hauteur et une description.
- Le banc des vrais dépôts relève, pour une image publiée, sa fiche dans le dépôt et la présence de
  ses octets sur la branche des images ; le test statique juge que la fiche porte ses
  renseignements et que les octets sont rangés sous la même identité.

**État du code.** Chaque fiche de `content/medias/` porte déjà `id`, `nomOrigine`, `format`,
`largeur`, `hauteur` et `description`. La publication écrit la fiche dans le dépôt et les octets
sur la branche des images, sous la même identité (ADR-0020). Le banc
(`scripts/batir-site-jetable.mjs`, partie `depot-du-client/`) prépare déjà de vrais dépôts avec
git, images comprises, et consigne ses relevés dans un `resultat.json`.

**Décisions à respecter.**

- FR-108 est gardé, pas reconstruit : aucun code de production ne change. Si un contrôle révèle
  une fiche incomplète, le dire et s'arrêter plutôt que de corriger en passant.
- Le mode est « test après » : le comportement existe déjà, donc un test écrit d'abord serait vert
  tout de suite. Le seul code écrit avant les tests est le relevé du banc.
- Le banc joue de vrais dépôts et le test statique juge sa consigne (ADR-0014). Aucun faux de la
  plateforme.
- Ce ticket touche le même script de banc que les tickets 01 et 03 : il ne se joue pas en même
  temps qu'eux.

**Hors périmètre.** La commande de reconstruction (01), la procédure (02, 03), l'épreuve (05).
Changer la forme d'une fiche ou le rangement des octets.

**Références.** `design.md` (D7) et `test-plan.md` du change, ADR-0014, ADR-0020.

## Critères

- [x] Quand on lit les fiches d'images du contenu de départ du produit, chacune porte une identité, un nom d'origine, une largeur, une hauteur et une description   (SC-04a)
- [x] Quand l'éditrice publie une page qui pose une image qu'elle a ajoutée, le dépôt porte la fiche de cette image avec ses quatre renseignements, et la branche des images porte ses octets sous la même identité   (SC-04b)
