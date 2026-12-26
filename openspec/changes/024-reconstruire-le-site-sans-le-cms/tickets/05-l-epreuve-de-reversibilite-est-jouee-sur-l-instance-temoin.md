# 05 — L'épreuve de réversibilité est jouée sur l'instance témoin

**Bloqué par :** 01, 02, 03
**Vérif :** observé
**Fichiers :** `docs/cahier-de-test.md`

## Ce que ça livre

Les tickets 01 à 03 prouvent la reconstruction sur un poste de développement et sur des dépôts
jetables. Cela ne prouve pas la promesse : qu'un tiers, sans aucun compte et sans le produit,
rebâtisse le site d'un vrai client depuis ce qui est déposé chez lui (SC-011).

Après ce ticket, l'épreuve est jouée sur l'instance témoin, livrée sur des comptes qui ne sont pas
ceux de l'intégrateur, et sa sortie est gardée, datée.

**Ce que ce ticket livre :**

- L'instance témoin reçoit la procédure par un passage de version, tel que la procédure de
  livraison le décrit, depuis une étiquette qui porte les tickets 01 à 03.
- Dans un environnement neuf, le dépôt de l'instance témoin est cloné et sa procédure déposée est
  suivie à la lettre, sans rien d'autre. La reconstruction aboutit et le site reconstruit est servi
  depuis ses seuls fichiers.
- Le site reconstruit est comparé au site en ligne : le texte visible de chaque page, ses
  formulaires, et pour chaque image sa description, ses dimensions et son emplacement ; puis le
  rendu au navigateur, à largeur égale. Aucun écart de contenu n'est attendu.
- Au navigateur, un formulaire du site reconstruit est envoyé : le constat de ce que lit le
  visiteur est relevé.
- La sortie de l'épreuve (date, versions des outils, relevés, comparaison, captures) est gardée
  hors du dépôt du produit et du dépôt du client. Elle dit que l'instance témoin n'a qu'un petit
  contenu.
- Le cahier de recette gagne le chapitre de cette épreuve, avec ses cas et leurs verdicts.

**État du code.** La commande de reconstruction (01), le texte de la procédure (02) et son dépôt
par la préparation (03) sont livrés. L'instance témoin est en service sur des comptes qui ne sont
pas ceux de l'intégrateur, et les accès de l'intégrateur y ont été retirés. Le § 53 du cahier de
recette décrit la méthode de relevé de l'épreuve précédente (texte visible, images) ; ses outils
sont gardés avec les preuves de cette épreuve, hors du dépôt.

**Décisions à respecter.**

- Environnement neuf : un conteneur ou un compte de poste vierge, avec `git` et la version de Node
  que la procédure nomme, sans le dépôt du produit, sans outil de la plateforme connecté, sans
  variable de compte.
- Le dépôt témoin y arrive par un clone, après un accès en lecture seule rouvert puis retiré par
  l'humain, ou par une archive qu'il transmet. Le retrait de l'accès est un cas de l'épreuve.
- Les gestes de l'humain ne se devinent pas et ne se remplacent pas : poser l'étiquette (une
  version nouvelle ou une version de correction, c'est lui qui le dit), faire passer l'instance
  témoin à cette version, ouvrir puis retirer l'accès au dépôt.
- Ce ticket se joue en session avec l'humain, pas par l'enchaînement automatique d'un ticket, qui
  ne sait pas attendre ces gestes. Sa review se fait à part, ensuite.
- La recette au navigateur est jouée par l'agent ; ce qu'il ne peut pas constater est remis à
  l'humain, pas attesté à sa place.
- La sortie et toute archive du dépôt témoin sont gardées hors de tout dépôt versionné. Elles ne
  portent ni clé ni adresse privée.
- Si un écart apparaît, il est consigné tel quel dans la sortie. Corriger le produit est un autre
  travail, pas une retouche faite pendant l'épreuve.

**Hors périmètre.** Héberger le site reconstruit en ligne. Brancher de quoi recevoir les demandes.
L'identité binaire avec le site en ligne. Le dossier d'instance et la passation à un tiers. La mise
à jour de la feuille de route, faite à part après la livraison.

**Références.** `design.md` (D1, D6), `test-plan.md` et `security-review.md` (menaces 2 et 5) du
change, `docs/cahier-de-test.md` § 53, `docs/livraison.md` › « Passer à une nouvelle version ».

## Critères

- [x] Quand la procédure du dépôt de l'instance témoin est suivie à la lettre dans un environnement neuf, sans compte, sans clé et sans le dépôt du produit, la reconstruction aboutit et le site reconstruit se sert depuis ses seuls fichiers   (SC-05a)
  Constaté au second environnement ; refusé dans un conteneur Docker aux réglages par défaut — voir les écarts consignés au § 54 du cahier (CT-54.1).
- [x] Quand les pages du site reconstruit sont comparées à celles du site en ligne, chaque page en ligne a sa page reconstruite, avec les mêmes textes et les mêmes formulaires   (SC-05b)
- [x] Quand les pages du site reconstruit sont comparées à celles du site en ligne, chaque image en ligne figure dans la page reconstruite, au même emplacement, avec la même description et les mêmes dimensions   (SC-05c)
- [x] Quand une même page est ouverte en ligne et dans le site reconstruit, à la même largeur d'écran, les deux ont la même mise en page   (SC-05d)
- [x] Quand un visiteur envoie le formulaire d'une page du site reconstruit, servi sans rien qui reçoive la demande, la page lui dit que sa demande n'a pas pu être envoyée, et sa saisie est conservée   (SC-05e)
- [x] Quand l'épreuve est terminée, sa sortie, datée, est conservée hors du dépôt du produit et du dépôt du client   (SC-05f)
