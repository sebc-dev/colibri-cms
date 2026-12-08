# 06 — Le contrôle d'instance refuse un identifiant de l'intégrateur dans l'auteur ou le message d'un enregistrement

**Bloqué par :** 05
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/controle.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/controle-d-instance-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

Avant le premier envoi vers le dépôt du client, l'intégrateur lance le contrôle d'instance avec la
liste de ses propres identifiants à proscrire (`controler <dépôt> --proscrire a,b,…`). Le contrôle
cherche aujourd'hui ces identifiants dans les fichiers versionnés. Après ce ticket, il les cherche
aussi dans l'historique git du dépôt : le nom et l'adresse de l'auteur de chaque enregistrement,
ceux de la personne qui l'a posé, et son message, sur toutes les branches.

**État du code.** Le contrôle lit les fichiers que rend `git ls-files`, par un accès `lister`. Il ne
lit pas l'historique. La préparation du dépôt pose ses enregistrements sous une identité neutre
exportée comme constante (ticket précédent) : un dépôt qui vient d'être préparé doit passer ce
contrôle.

**Ce que ce ticket livre** :

- Un accès neuf de l'enveloppe, `historique(dépôt)`, qui lance `git log --all` avec un gabarit à
  séparateurs sans ambiguïté (octets nuls) et rend, par enregistrement : son identifiant abrégé, le
  nom et l'adresse de l'auteur, ceux de la personne qui l'a posé, et le message.
- La lecture prend les champs bruts, ceux qu'un fichier `.mailmap` ne réécrit pas, et ignore les
  objets de remplacement : le contrôle juge ce qui est réellement enregistré.
- Le jugement vit avec celui des fichiers versionnés, avec la même comparaison insensible à la
  casse. Le refus désigne l'enregistrement par son identifiant abrégé, dit l'endroit (auteur,
  personne qui l'a posé, message) et nomme l'identifiant proscrit tel que reçu de l'appel.
- **Aucun contenu lu dans l'historique n'est recopié sur la sortie** : ni le message, ni le nom, ni
  l'adresse. Un message d'enregistrement peut porter des séquences de contrôle du terminal.
- Un dépôt sans aucun enregistrement n'a pas d'historique à refuser : l'accès rend une liste vide.
  Tout autre échec de lecture est un refus, dit comme tel : un historique non lu ne passe pas pour
  propre.
- L'auteur, la personne qui a posé l'enregistrement et le message ne sont lus que si une liste à
  proscrire est donnée.
- Le contrôle reste sans écriture : aucun enregistrement n'est ajouté, retiré ni modifié.
- `docs/livraison.md` (geste 2) dit que le contrôle lit aussi l'historique, et qu'il se joue sur un
  clone à jour.

**Tests.** Unité sur le jugement, l'accès `historique` doublé. Le vrai git est exercé par le script
qui bâtit les dépôts jetables avant les tests : il prépare un dépôt, y ajoute un enregistrement au
nom proscrit sur la branche des images et un fichier `.mailmap` qui renomme cet auteur, joue le
contrôle, consigne l'issue ; un test statique la juge. Oracle : la liste des refus, la sortie, et
l'état du dépôt avant et après. Cas limites : identifiant dans l'adresse seule ; dans la personne
qui a posé l'enregistrement seule ; autre casse ; message porteur d'une séquence d'échappement (la
sortie ne la contient pas) ; `.mailmap` qui masque l'auteur (le refus demeure) ; dépôt sans
enregistrement ; lecture qui échoue ; contrôle lancé sans liste à proscrire.

**Hors périmètre** : le contenu des anciennes versions des fichiers (ticket suivant) ; récupérer
les enregistrements de la forge avant de contrôler ; réécrire un historique refusé.

**Références** : ADR-0034, ADR-0035 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`.

## Critères

- [ ] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en désignant l'enregistrement et l'identifiant trouvé, quand un enregistrement de l'historique porte cet identifiant dans le nom ou l'adresse de son auteur, ou de la personne qui l'a posé   (SC-06a)
- [ ] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en désignant l'enregistrement et l'identifiant trouvé, quand le message d'un enregistrement de l'historique le porte   (SC-06b)
- [ ] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en désignant l'enregistrement, quand seul un enregistrement de la branche des images le porte   (SC-06c)
- [ ] Quand l'identifiant désigné figure dans l'auteur d'un enregistrement avec une autre casse, le contrôle échoue de la même façon   (SC-06d)
- [ ] Le contrôle lancé sur un dépôt dont chaque enregistrement porte l'identité neutre de la livraison, en désignant des identifiants qui ne figurent dans aucun enregistrement, n'émet aucun refus au titre de l'historique   (SC-06e)
- [ ] Quand l'historique du dépôt ne peut pas être lu, le contrôle échoue en le disant, sans tenir l'historique pour propre   (SC-06f)
- [ ] Que le contrôle refuse ou non, aucun enregistrement n'est ajouté, retiré ni modifié dans le dépôt   (SC-06g)
