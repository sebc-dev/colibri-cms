# 01 — Une instance en service reçoit une nouvelle version par la préparation rejouée

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `scripts/batir-site-jetable.mjs`, `tests/static/depot-du-client-statique.test.ts`, `docs/architecture/context.c4`

## Ce que ça livre

Une instance livrée doit pouvoir recevoir une version suivante du produit sans fichier propre à son
client et sans que le contenu de l'éditrice bouge (FR-105, FR-106). Le geste existe presque : la
préparation du dépôt, rejouée sur un dépôt déjà préparé, compose l'arbre de la version désignée,
y remet le contenu du dépôt, puis remplace les fichiers du clone. Rejouée avec **une autre**
version, elle fait donc une montée de version. Rien ne le prouve aujourd'hui : le banc des vrais
dépôts ne connaît qu'une étiquette, et le seul rejeu qu'il joue est celui de la même version.

Après ce ticket, le banc le prouve sur de vrais dépôts.

**Ce que ce ticket livre :**

- Le produit d'essai du banc porte **deux étiquettes**, la seconde postérieure à la première. Entre
  les deux, un fichier du produit est retiré, un autre est ajouté, et le contenu de départ change.
  Les tickets suivants du change s'appuient sur ce produit à deux étiquettes.
- Le banc porte deux dépôts de clients, préparés depuis la première étiquette, dont l'un a reçu une
  publication (contenu modifié, image ajoutée sur la branche des images), puis rejoue la
  préparation avec la seconde étiquette et consigne l'état avant et après.
- Le test juge la consigne : fichiers du produit, contenu, branche des images, identité et message
  de l'enregistrement, verdict du contrôle d'instance.
- La description de la relation entre l'intégrateur et la forge, dans le modèle d'architecture,
  dit qu'il fait aussi passer le dépôt à une nouvelle version. Aucune relation n'est ajoutée ; le
  modèle est validé après l'édition.

**Pourquoi `test` et non `tdd`.** Aucun comportement nouveau n'est écrit : le ticket prouve un
comportement qui existe. Chaque assertion neuve est prouvée par une panne volontaire du code,
restauré ensuite : un test qui reste vert sous la panne ne prouve rien. Si le banc révèle que la
préparation perd un fichier de contenu, garde un fichier retiré ou pose le contenu de départ de la
nouvelle version, c'est un défaut du produit : le ticket s'arrête et le dit, il ne l'absorbe pas.

**Dérogation déclarée.** Le fichier de test existant gagne des cas ; aucun cas ni aucune assertion
n'est retiré ni affaibli. Le rejeu avec la même version garde son test.

**Décisions à respecter.** Les tests tournent dans `workerd` et ne lancent aucune commande
(ADR-0014) : le banc, joué par Node avant les tests, joue les gestes et consigne ; le test juge la
consigne. Les valeurs factices du banc sont composées à l'exécution, pour qu'aucun fichier déposé
ne porte un identifiant que le contrôle refuse. La préparation désigne toujours un fichier
d'instance dans ce ticket : le rendre facultatif est le ticket 02.

**Hors périmètre.** Toute modification de l'outil de livraison. Le fichier d'instance facultatif
(02), l'inscription de la version et le refus d'un retour en arrière (03), le clone en retard (04).

**Références.** `design.md` (D1) du change, ADR-0035, ADR-0034, spec `livraison-d-instance`.

## Critères

- [ ] Quand la préparation est rejouée sur un dépôt déjà préparé, en désignant une version plus récente, le dépôt porte les fichiers de cette version, et un fichier du produit que cette version n'a plus n'y figure plus   (SC-01a)
- [ ] Quand la préparation est rejouée avec une version plus récente sur un dépôt dont l'éditrice a publié du contenu, chaque fichier du contenu du site est identique à ce qu'il était, octet pour octet, et le contenu de départ de la nouvelle version n'est pas posé   (SC-01b)
- [ ] Quand la préparation est rejouée avec une version plus récente, la branche des images porte les mêmes enregistrements qu'avant   (SC-01c)
- [ ] Quand les dépôts de deux clients sont portés à la même version, hors fichier d'instance et contenu du site, leurs fichiers sont identiques   (SC-01d)
- [ ] Quand la préparation est rejouée avec une version plus récente, sur un poste où une identité est réglée, l'enregistrement posé porte l'identité neutre de la livraison, comme auteur et comme personne qui l'a posé, et son message nomme la version posée   (SC-01e)
- [ ] Quand la préparation est rejouée avec une version plus récente, puis le contrôle d'instance lancé sur ce dépôt en désignant des identifiants qui n'y figurent pas, le contrôle rend « prêt »   (SC-01f)
