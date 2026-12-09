# 04 — Un dépôt préparé par l'outil passe le contrôle d'instance

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `scripts/batir-site-jetable.mjs`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

L'outil de livraison prépare le dépôt du client, puis l'intégrateur y lance le contrôle d'instance
avant le premier envoi. Rien ne prouve aujourd'hui qu'un dépôt préparé correctement passe ce
contrôle en entier. Après ce ticket, le banc des vrais dépôts le prouve, et deux vérifications
voisines disent ce que leur titre annonce (FR-098, SC-013).

**État du code.** Le banc prépare deux dépôts d'essai, `a` et `b`, joue le contrôle sur plusieurs
dépôts, et consigne les résultats que le test statique juge. Trois vérifications laissent passer
plus que leur titre :

- La préparation n'est exigée aboutie (code 0) que pour le dépôt `a`.
- Sur le dépôt à l'historique neutre, le test exige seulement l'absence de refus au titre de
  l'historique. Le contrôle y rend en fait le code 1, pour trois raisons étrangères à
  l'historique : le fichier d'instance d'essai porte un domaine réservé et un compte d'exemple, et
  les identifiants désignés au contrôle sont écrits en clair dans le script du banc, que la
  préparation dépose dans le dépôt.
- Pour une ancienne version portée par la seule branche des images, le test exige que le fichier
  soit nommé, pas que le refus dise « ancienne version ». La sortie le dit déjà.

**Ce que ce ticket livre :**

- Le test exige que la préparation aboutisse pour le dépôt `a` et pour le dépôt `b`.
- Le banc prépare un dépôt que le contrôle accepte en entier : un fichier d'instance prêt (domaine
  qui n'est pas réservé, compte qui n'est pas celui d'exemple, adresse d'expéditeur dans ce
  domaine), et des identifiants à proscrire composés à l'exécution, pour qu'aucun fichier déposé ne
  les porte. Le test exige le code 0 et le message « prêt ».
- Le test exige que le refus d'une ancienne version de la branche des images dise « ancienne
  version ».

**Pourquoi `test` et non `tdd`.** Aucun code de production n'est écrit : le ticket durcit des
vérifications d'un comportement qui existe. Chaque assertion neuve est prouvée par une panne
volontaire du code, restauré ensuite : un test qui reste vert sous la panne ne prouve rien. Si le
dépôt propre révèle que le contrôle refuse un dépôt préparé correctement, c'est un défaut du
produit : le ticket s'arrête et le dit, il ne l'absorbe pas en assouplissant le test.

**Dérogation déclarée.** Des tests existants du test statique gagnent des assertions. Aucune n'est
retirée ni affaiblie ; le test du dépôt à l'historique neutre garde la sienne.

**Décisions à respecter.** Les tests tournent dans `workerd` et ne lancent aucune commande
(ADR-0014) : le banc, joué par Node avant les tests, joue les gestes et consigne ; le test statique
juge la consigne. Les valeurs factices du banc sont composées à l'exécution, pour ne pas déclencher
le contrôle des secrets du produit lui-même.

**Hors périmètre.** Retirer le script du banc de ce que la préparation dépose chez le client : la
question est ouverte, elle demande sa propre décision. Toute modification de l'outil de livraison
ou du contrôle.

## Critères

- [ ] Quand la préparation est jouée sur un dépôt vide avec un fichier d'instance prêt, puis le contrôle d'instance lancé sur ce dépôt en désignant des identifiants qui n'y figurent pas, le contrôle rend « prêt »   (SC-04a)
- [ ] Quand deux dépôts sont préparés de la même version du produit avec deux fichiers d'instance, la préparation aboutit pour chacun des deux   (SC-04b)
- [ ] Quand le contrôle est lancé en désignant un identifiant de l'intégrateur, et que seule une ancienne version d'un fichier de la branche des images le porte, le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version   (SC-04c)
