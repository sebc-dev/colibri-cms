# 01 — Le dossier d'instance comble les manques de l'épreuve

**Bloqué par :** aucun — démarrable tout de suite
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/README.md`, `docs/dossier-d-instance/fiche-d-instance.md`, `docs/dossier-d-instance/redeploiement.md`, `docs/dossier-d-instance/publication.md`, `docs/dossier-d-instance/reetablissement.md`, `docs/livraison.md`, `tests/unit/dossier-d-instance-epreuve.test.ts`

## Ce que ça livre

L'épreuve de passation (§ 56 du cahier de test) a demandé des questions à l'intégrateur là où le
dossier devait suffire. Après ce ticket, la fiche se remplit à sa seule lecture, et les procédures
disent ce qu'elles taisaient : où est « Retry build », quel dépôt viser, que faire de l'ancienne clé,
d'un lien ou d'un code qui n'arrive pas, d'un retour à une adresse déjà vérifiée, et comment on entre
dans l'administration. Les treize critères suivent les treize manques de l'issue #514.

## Décisions à respecter

- Le design du change, D1 à D9.
- Le dossier reste générique : ni nom, ni adresse, ni domaine, ni dépôt d'une instance, ni identifiant
  de l'intégrateur.
- Les tests existants du dossier restent tels quels et doivent passer : ils gardent l'absence
  d'introduction dans la fiche, l'absence de lieu de rangement, les mots de « Publier », et le bloc de
  commandes du réétablissement.
- Les étapes numérotées de `publication.md` ne changent pas : elles sont celles de l'écran « Aide ».
- Le texte n'écrit rien qui dépende du défaut suivi par l'issue #511.

## Hors périmètre

- L'adresse de test qui n'a rien reçu pendant l'épreuve : cause non établie, à rejouer.
- L'absence de déconnexion dans l'administration.
- Les autres questions des lectures à froid ; la situation 3 du redéploiement ; la reconstruction.
- `docs/cahier-de-test.md` et `docs/roadmap.md`.

## Critères

- [x] Dans la table des comptes de la fiche, chaque compte porte, sur sa ligne, l'endroit où lire la réponse   (SC-01a)
- [x] La fiche nomme le fournisseur de la plateforme et celui du dépôt, et demande celui du nom de domaine et celui de la boîte de l'adresse autorisée   (SC-01b)
- [x] La fiche demande pour chaque compte le nom qui le désigne chez son fournisseur, et dit que ce nom désigne le compte à ouvrir quand deux comptes sont au même nom   (SC-01c)
- [x] La ligne du nom de domaine dit quoi écrire quand il est enregistré chez la plateforme, pour que les deux lignes se lisent comme un seul compte   (SC-01d)
- [x] La fiche dit comment rattacher à une autre boîte un compte qui dépend de celle de l'adresse autorisée, et par quel compte commencer   (SC-01e)
- [x] La situation 1 dit que « Retry build » s'atteint en ouvrant la ligne de la construction ou par le menu à trois points de cette ligne, et qu'il est proposé aussi sur une construction réussie   (SC-01f)
- [x] La fiche demande le dépôt du site sur une ligne à remplir, et la situation 2 désigne par cette ligne le dépôt que la clé neuve doit viser   (SC-01g)
- [x] La situation 2 dit que l'ancienne clé reste valable tant qu'elle n'est pas supprimée, et la fait supprimer après une publication réussie   (SC-01h)
- [x] Le geste 1 du réétablissement dit comment constater que l'adresse est déjà vérifiée, qu'aucun lien n'est alors à attendre, et de passer au geste 2   (SC-01i)
- [x] Le geste 2 du réétablissement fait lire et noter l'adresse en place avant le bloc de commandes qui l'efface   (SC-01j)
- [x] Quand le code de connexion n'arrive pas, le réétablissement fait vérifier l'adresse saisie, les indésirables, la marque de l'adresse de destination, la liaison d'envoi et le journal, et dit quoi faire si rien n'explique l'absence   (SC-01k)
- [x] Le réétablissement décrit le retour à une adresse déjà vérifiée quand l'éditrice n'entre plus : les gestes à rejouer, celui qui se saute, le nouveau code de secours à créer   (SC-01l)
- [x] « Publier » dit, avant ses étapes, comment demander le code et le recopier, qu'il est valable quinze minutes sur l'appareil et le navigateur qui l'ont demandé, que cinq codes au plus partent par heure, et qu'une faute de frappe dans l'adresse ne se voit pas à l'écran   (SC-01m)
