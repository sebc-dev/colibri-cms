# 05 — Le contrôle refuse une mise à niveau de la base qui retire, renomme ou efface

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/core/mises-a-niveau/controle.ts`, `tests/unit/controle-des-mises-a-niveau.test.ts`, `tests/static/mises-a-niveau-statique.test.ts`, `docs/architecture.md`

## Ce que ça livre

Quand une instance reçoit une nouvelle version, sa base est mise à niveau **avant** que la version
soit déployée (ADR-0035). Pendant ce temps, l'ancienne version, encore en ligne, lit et écrit sur
la base de la nouvelle. Si une mise à niveau échoue, l'ancienne version reste en ligne sur une base
à mi-chemin. Et une instance peut sauter plusieurs versions d'un coup. Une seule règle tient ces
trois situations et garantit qu'aucun brouillon ni aucun contenu publié n'est perdu (FR-106) : une
mise à niveau ne fait qu'ajouter (ADR-0037, invariant I20).

Cette règle n'est tenue par rien aujourd'hui. Après ce ticket, un contrôle du produit refuse une
mise à niveau qui l'enfreint.

**Ce que ce ticket livre :**

- Un contrôle qui lit le texte d'une mise à niveau et rend la liste de ses refus : pour chacun, le
  nom du fichier et l'instruction (ou la colonne) en cause.
- Il refuse : le retrait d'une table, le retrait d'une colonne, le renommage d'une table ou d'une
  colonne, l'effacement de lignes, et l'ajout d'une colonne obligatoire sans valeur par défaut.
- Il accepte : l'ajout d'une table, d'un index, d'une colonne facultative ou dotée d'une valeur par
  défaut, et le remplissage d'une colonne.
- Il ne juge pas les mises à niveau de la première version livrée : les dix-sept premières, jusqu'à
  celle du remplacement de l'adresse autorisée comprise. Le seuil est une constante unique.
- Un test joue ce contrôle sur les mises à niveau du produit : il n'en refuse aucune aujourd'hui,
  et rougira à la première mise à niveau fautive.
- Dans le document d'architecture, la ligne de l'invariant I20 ne dit plus que son porteur n'est
  pas posé.

**État du code.** Le produit porte dix-sept mises à niveau, toutes présentes dans la première
version livrée ; une seule renomme une table, et elle est sous le seuil. Aucune n'a été ajoutée
depuis. Les tests lisent déjà une mise à niveau en texte pour l'appliquer. Aucun contrôle ne lit
leur contenu.

**Cas limites à couvrir.** Casse mêlée ; instruction sur plusieurs lignes ; mot proscrit dans un
commentaire ou dans une chaîne, qui ne doit pas faire refuser ; ajout de colonne obligatoire avec
valeur par défaut (accepté), obligatoire seule (refusé), facultative (accepté) ; fichier au numéro
égal au seuil (non jugé), juste au-dessus (jugé).

**Décisions à respecter.**
- La logique est pure : elle reçoit un nom de fichier et un texte, ne lit aucun fichier et
  n'importe ni le framework ni la plateforme (I2). Le test qui lit les fichiers du produit les
  importe en texte, comme les tests existants (ADR-0014).
- Le contrôle ne modifie aucune mise à niveau et n'en ajoute aucune.
- Aucun fichier de mise à niveau ne désactive la vérification des contraintes (I17, ADR-0030).

**Limite connue, à ne pas combler ici.** Le contrôle ne juge pas le sens d'un remplissage : une
instruction qui écrase une colonne existante n'est pas détectée. L'ADR-0037 le dit ; le jeu figé
(ticket 06) et la review le rattrapent.

**Hors périmètre.** Écrire une mise à niveau. Reconstruire une table pour en changer une
contrainte : la règle l'interdit, et une dérogation s'arbitre en review, pas ici. Brancher ce
contrôle sur une étape de la CI au-delà de la suite de tests.

**Références.** ADR-0037, ADR-0035, `docs/architecture.md` (I20, I17), `design.md` (D6) et
`test-plan.md` du change.

## Critères

- [x] Quand le contrôle lit une mise à niveau postérieure à la première version livrée qui retire une table ou une colonne, le contrôle échoue en nommant le fichier et l'instruction   (SC-05a)
- [x] Quand le contrôle lit une mise à niveau postérieure à la première version livrée qui renomme une table ou une colonne, le contrôle échoue en nommant le fichier et l'instruction   (SC-05b)
- [x] Quand le contrôle lit une mise à niveau postérieure à la première version livrée qui efface des lignes, le contrôle échoue en nommant le fichier et l'instruction   (SC-05c)
- [x] Quand le contrôle lit une mise à niveau qui ajoute une colonne obligatoire sans valeur par défaut, le contrôle échoue en nommant le fichier et la colonne   (SC-05d)
- [x] Quand le contrôle lit une mise à niveau qui ajoute une table, un index, ou une colonne facultative ou dotée d'une valeur par défaut, le contrôle ne refuse rien   (SC-05e)
- [x] Quand le contrôle lit les mises à niveau que portait déjà la première version livrée, il ne refuse rien à leur titre   (SC-05f)
- [x] Quand le contrôle est joué sur les mises à niveau du produit, il ne refuse rien   (SC-05g)
