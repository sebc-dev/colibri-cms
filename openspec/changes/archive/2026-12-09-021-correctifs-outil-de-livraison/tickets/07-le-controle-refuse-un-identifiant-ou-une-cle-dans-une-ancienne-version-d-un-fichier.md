# 07 — Le contrôle d'instance refuse un identifiant de l'intégrateur ou une clé d'accès dans une ancienne version d'un fichier

**Bloqué par :** 06
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/controle.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/controle-d-instance-depot.test.ts`, `tests/static/depot-du-client-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

Un identifiant de l'intégrateur ou une clé d'accès enregistré dans un fichier, puis retiré par un
enregistrement suivant, n'est plus dans les fichiers du dépôt du client, mais reste lisible dans
son historique par quiconque le clone. Après ce ticket, le contrôle d'instance lit le contenu de
chaque ancienne version de chaque fichier, sur toutes les branches, et refuse le dépôt s'il y
trouve l'un ou l'autre.

**État du code.** Le contrôle applique deux recherches au contenu des fichiers versionnés : les
identifiants à proscrire reçus de l'appel, et les valeurs qui ont la forme d'une clé d'accès au
dépôt ou à la plateforme. Pour une clé, le refus nomme le fichier et la ligne, jamais la valeur. Le
contrôle lit déjà l'auteur et le message des enregistrements (ticket précédent), pas le contenu des
anciennes versions.

**Ce que ce ticket livre** :

- Un accès neuf de l'enveloppe, `anciennesVersions(dépôt)`, qui rend chaque contenu enregistré dans
  l'historique : la liste des objets atteignables depuis toutes les références
  (`git rev-list --all --objects`), puis le contenu de chaque fichier (`git cat-file --batch`), une
  seule fois par contenu distinct, avec le chemin sous lequel il a été enregistré. La lecture se
  fait en flux, sans garder tous les contenus en mémoire, et ignore les objets de remplacement.
- Le jugement réemploie celui des fichiers versionnés, sans le dupliquer : même recherche des
  identifiants, mêmes formes de clé.
- Un contenu identique à celui d'un fichier versionné courant n'est pas rejugé, pour ne pas doubler
  chaque refus.
- Le refus nomme le chemin et dit qu'il s'agit d'une ancienne version. Pour une clé, il garde le
  numéro de ligne et ne recopie ni la valeur ni aucune partie d'elle.
- Les anciennes versions sont **toujours** lues, avec ou sans liste à proscrire : la recherche des
  clés d'accès ne dépend pas de cette liste.
- Les images de la branche des images sont lues comme les autres fichiers : la règle des fichiers
  versionnés est « quel qu'il soit ».
- Une lecture qui échoue est un refus, dit comme tel.
- `docs/livraison.md` (geste 2) dit ce que le contrôle lit, et quoi faire d'un refus sur une
  ancienne version : avant le premier envoi, rejouer la préparation sur un clone neuf ; après, pour
  une clé, la révoquer chez son émetteur et en créer une autre, puisque l'historique de la forge ne
  se réécrit pas. Un tel dépôt restera refusé : le refus est le signal voulu.
- La durée du contrôle est mesurée sur le dépôt de recette, branche des images comprise, et notée
  dans la description de la PR.

**Tests.** Unité sur le jugement, l'accès `anciennesVersions` doublé. Le vrai git est exercé par le
script qui bâtit les dépôts jetables avant les tests : il enregistre un fichier porteur d'un
identifiant proscrit puis d'une clé factice, les retire par un enregistrement suivant, supprime un
autre fichier porteur, joue le contrôle et consigne l'issue ; un test statique la juge. Oracle : la
liste des refus et la sortie, où la valeur de la clé factice et ses fragments sont cherchés. Cas
limites : identifiant retiré d'un fichier encore présent ; fichier supprimé ; ancienne version sur
la branche des images ; clé factice ancienne, sans liste à proscrire ; même contenu dans un fichier
courant (un seul refus) ; dépôt sans enregistrement ; aucune ancienne version porteuse.

**Hors périmètre** : réécrire l'historique ; révoquer une clé à la place de son titulaire ; lire
les métadonnées internes des images ; récupérer les enregistrements de la forge avant de contrôler.

**Références** : ADR-0034, ADR-0035 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`.

## Critères

- [x] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en nommant le fichier et en disant qu'il s'agit d'une ancienne version, quand ce fichier a porté l'identifiant dans une version enregistrée et qu'un enregistrement suivant l'en a retiré   (SC-07a)
- [x] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en nommant le fichier et en disant qu'il s'agit d'une ancienne version, quand un fichier qui portait l'identifiant a été supprimé du dépôt par un enregistrement suivant   (SC-07b)
- [x] Le contrôle lancé en désignant un identifiant de l'intégrateur échoue en nommant le fichier, quand seule une ancienne version d'un fichier de la branche des images le porte   (SC-07c)
- [x] Quand un fichier a porté une valeur de la forme d'une clé d'accès dans une version enregistrée et qu'un enregistrement suivant l'en a retirée, le contrôle échoue en nommant ce fichier et en disant qu'il s'agit d'une ancienne version, et le message ne reproduit ni la valeur ni aucune partie d'elle   (SC-07d)
- [x] Le contrôle lancé sans désigner d'identifiant, sur un dépôt dont une ancienne version d'un fichier porte une valeur de la forme d'une clé d'accès, échoue en nommant ce fichier   (SC-07e)
- [x] Quand aucune version enregistrée d'aucun fichier ne porte de valeur de la forme d'une clé d'accès, aucun refus n'est émis au titre de l'historique   (SC-07f)
