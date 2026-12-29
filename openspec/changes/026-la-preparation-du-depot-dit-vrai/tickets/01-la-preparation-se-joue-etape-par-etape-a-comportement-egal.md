# 01 — La préparation se joue étape par étape, à comportement égal

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/preparation-du-depot.ts`, `tests/unit/preparation-du-depot.test.ts`, `docs/architecture/context.c4`

## Ce que ça livre

L'outil de livraison prépare le dépôt d'un client par son geste `depot` : à partir d'une version du
produit et d'un fichier d'instance, il compose les fichiers à l'écart, les vérifie, puis les écrit
et les enregistre dans le clone du dépôt du client, et amorce la branche des images au premier
remplissage. Après ce ticket, la préparation fait et dit exactement ce qu'elle faisait et disait
avant, mais sa suite d'étapes est du code typé du produit, découpé en étapes nommées, que les tests
peuvent jouer avec des réponses fabriquées. C'est le préalable des tickets 02 (lecture échouée
rapportée sous sa cause), 03 (arrêt pendant l'écriture) et 04 (arrêt sur la branche des images),
qui corrigent des arrêts qu'aucun test ne peut provoquer aujourd'hui (FR-098, FR-105, FR-106).

**État du code.** La suite des étapes tient dans une seule fonction de l'outil, longue de 230
lignes, en sept étapes numérotées : fichier d'instance, version et dépôt, tête de l'origine,
version en place, extraction de la version, contenu et images, écriture, branche des images. Elle
reçoit en paramètre le moyen de lancer une commande, mais lit et écrit les fichiers directement.
Seuls ses jugements élémentaires (premier remplissage ou rejeu, choix des images, tête de l'origine,
nom de version) sont déjà dans le code typé du produit. L'outil échappe à l'analyse à types du
projet, qui ne lit que les `.ts`. Les tests tournent dans `workerd` et ne lancent aucune commande :
la préparation n'est jouée que par le banc des vrais dépôts, comme programme séparé, avant les
tests.

**Ce que ce ticket livre :**

- Un module typé, dans le dossier des adaptateurs d'instance, porte la préparation et ses étapes.
  Il reçoit en paramètre tout ce qui touche au poste : le lancement d'une commande (le type déjà
  employé par la création de la base et le semis) et un petit jeu d'accès aux fichiers — lire un
  texte, écrire un texte, lister un dossier, tester une existence, créer un dossier temporaire,
  copier, retirer. Il n'importe aucun module `node:` : les tests le chargent dans `workerd`.
- Chaque étape rend soit « continuer, avec ces faits », soit « arrêter, avec ce message ». Aucune
  étape ne lit une variable d'une autre : ce qu'une étape apprend passe par ce qu'elle rend. Le
  dossier temporaire est créé et retiré par l'enchaînement, qu'il aboutisse ou non.
- L'outil fournit les accès réels et réduit sa fonction de préparation à cet appel. Sa signature
  exportée ne change pas : la recette et le banc l'appellent.
- Chaque message, de réussite comme de refus, garde son texte à l'identique. L'ordre des commandes
  lancées et leurs arguments ne changent pas.
- Le commentaire de trace de la relation « l'intégrateur prépare le dépôt du client », dans le
  modèle d'architecture, nomme le nouveau module. Aucune relation n'est ajoutée ni retirée.

**Preuve attendue.** Les tests écrits ici figent le comportement en place comme référence, avec un
lancement de commandes fabriqué et des accès aux fichiers en mémoire. Les tests existants du banc
des vrais dépôts (premier remplissage, rejeu, refus, identité neutre, clé non confiée) restent
verts sans aucune retouche : c'est la preuve que le déplacement n'a rien changé.

**Hors périmètre.** Toute correction de message ou de comportement (tickets 02, 03, 04) : un arrêt
qui dit faux aujourd'hui dit encore faux après ce ticket. Les autres gestes de l'outil. L'extension
de l'analyse à types aux scripts.

## Critères

- [ ] Quand la préparation refuse avant d'avoir écrit dans le dépôt, le message dit que le dépôt n'a pas été modifié, et le dépôt est identique à ce qu'il était   (SC-01a)
- [ ] Lancée sur un dépôt qui porte des modifications non enregistrées, la préparation s'arrête en nommant chaque chemin modifié, et le dépôt n'est pas modifié   (SC-01b)
- [ ] Quand la liste des images de la source est lue et qu'une image désignée par le contenu de départ n'y figure pas, la préparation s'arrête en nommant l'image introuvable, et le dépôt n'est pas modifié   (SC-01c)
