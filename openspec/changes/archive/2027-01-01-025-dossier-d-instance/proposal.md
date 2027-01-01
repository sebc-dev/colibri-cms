## Why

Le produit promet qu'un site livré survit à la disparition de l'intégrateur. Les gestes existent
(changes 020 à 024), mais ils sont écrits pour l'intégrateur, avec son poste et son clone du produit.
Le jour où un autre prestataire reprend l'instance, rien ne lui dit quels comptes existent, à quel
nom, ni comment remettre le site en ligne, publier, rebâtir le site ou rendre l'administration à
une éditrice qui a perdu sa boîte et son code de secours.

Ce change sert l'Epic D, story « Dossier d'instance » (`docs/roadmap.md`), la dernière story ouverte
de la feuille de route. Il couvre FR-110 à FR-116 et FR-119, et produit la preuve de SC-014. Il vient
maintenant parce que les quatre procédures qu'il rassemble sont toutes livrées, et qu'une consigne
d'exploitation attend ce dossier (`docs/security.md` : la clé du dépôt meurt après un an sans usage).

## What Changes

- **Un modèle de dossier d'instance, commun à tous les clients.** Le produit porte le texte du
  dossier, sans mise en page : ce qu'est le dossier, puis quatre procédures écrites pour un tiers qui
  n'a que les accès du client. Le texte ne nomme ni l'intégrateur ni aucun de ses comptes.
- **Une fiche à remplir pour chaque instance.** Elle recense l'adresse du site et celle de son
  administration, les comptes ouverts pour l'instance et le nom au titre duquel chacun l'est, et
  les comptes dont la récupération dépend de la boîte de l'adresse autorisée. Elle s'adresse au
  client, sans introduction ni consigne de livraison pour la personne qui la remplit. Elle ne demande ni la valeur ni le lieu de rangement d'aucun
  identifiant : où le client range ses accès relève de lui seul (arbitrage du 2026-12-28). La
  fiche remplie ne va dans aucun dépôt.
- **La procédure de redéploiement** (FR-114) : relancer la mise en ligne, remplacer une clé qui
  n'est plus acceptée, refaire le raccordement et la base, depuis les seuls comptes du client.
- **La procédure de publication** (FR-115) : écrite avec les mots de l'éditrice, sans terme de
  développeur.
- **La procédure de reconstruction** (FR-116) : le dossier renvoie à celle que le dépôt du client
  porte déjà (change 024), sans la recopier.
- **La procédure de réétablissement** (FR-119) : remettre une adresse autorisée et permettre un
  nouveau code de secours quand la boîte et le code sont perdus, depuis le compte du client, sans
  jamais retrouver l'ancien code. Dans ce change, elle est faite de commandes écrites, que le tiers
  tape dans le compte du client ; un contrôle du produit garde ces commandes d'accord avec la base.
- **Un écran « Aide » dans l'administration.** Il porte la documentation commune qui s'adresse à
  l'éditrice : publier, retrouver son administration, à qui remettre le dossier. Il est le même
  pour toutes les instances et ne porte aucune donnée de l'instance. Cet ajout a été demandé le
  2026-12-26 ; il ne correspond à aucun FR de `docs/vision.md`, que l'humain complétera s'il le
  retient. FR-117 le borne : aucun terme de développeur.
- **L'épreuve de passation est jouée** (SC-014). Sur le serveur de recette, un tiers qui n'a que
  les accès aux comptes de cette instance et le dossier, en texte brut, redéploie puis publie une
  modification, sans question à l'intégrateur. Sa sortie est gardée, datée. L'instance témoin n'est
  plus en service depuis le 2026-12-28 : l'épreuve ne se joue pas sur des comptes étrangers à
  l'intégrateur, et le cahier le dit.

La mise en forme du dossier avec la charte de l'intégrateur est **hors de ce change**. Elle habille
le texte ; elle ne retire ni ne réécrit aucun geste.

Aucun changement cassant.

## Capabilities

### New Capabilities
- `dossier-d-instance` : le modèle commun, la fiche de l'instance, les quatre procédures, la remise
  du dossier au client et l'épreuve de passation.
- `aide-de-l-administration` : l'écran « Aide » de l'administration, son contenu commun à toutes
  les instances et ses limites.

### Modified Capabilities

Aucune. L'outil de livraison (`livraison-d-instance`), le moyen de reprise (`moyen-de-reprise`), le
remplacement de l'adresse (`remplacement-adresse-autorisee`) et la mise en page de l'administration
(`mise-en-page-administration`) gardent leurs exigences : l'écran « Aide » s'atteint depuis l'écran
Réglages, comme « Code de secours » et « Adresse e-mail », sans toucher au menu.

## Impact

- **Documents du produit** : un dossier `docs/dossier-d-instance/` neuf (modèle, fiche à remplir,
  procédures) ; `docs/livraison.md` gagne le geste de remise du dossier ; `docs/security.md` perd la
  consigne en attente, reprise par le dossier ; le cahier de recette gagne l'épreuve de passation ;
  la feuille de route.
- **Administration** : un écran de plus, statique, derrière la session, et un lien depuis Réglages.
- **Contrôles du produit** : un contrôle qui joue les commandes du réétablissement sur une base de
  test, un contrôle sur les mots de l'écran « Aide » et de la procédure de publication, un contrôle
  qui refuse tout identifiant de l'intégrateur dans le modèle.
- **Serveur de recette** : une session de ses comptes ouverte par l'humain pour l'épreuve ; une
  adresse de destination de plus, le temps de l'épreuve ; sa clé du dépôt remplacée ; son adresse
  autorisée changée puis rétablie.
- **Outil de livraison** : inchangé. Un geste outillé pour le réétablissement est prévu **plus
  tard**, après les premiers clients ; il remplacera alors les commandes écrites.
- **Hors périmètre** : la mise en forme du dossier ; le geste outillé de réétablissement ; le dépôt
  automatique du dossier chez le client ; toute donnée d'instance affichée dans l'administration.
