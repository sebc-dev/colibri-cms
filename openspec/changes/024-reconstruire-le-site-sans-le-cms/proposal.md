## Why

La promesse du produit est un site qui survit à la disparition de l'intégrateur. Elle tient
aujourd'hui pour l'instance en service (changes 020 à 023), mais pas pour le jour où le client veut
partir : rien, dans ce qui est déposé chez lui, ne dit comment rebâtir son site sans
l'administration et sans aucun compte. Le dépôt porte pourtant déjà tout le nécessaire : le code du
site, le contenu publié et les images.

Ce change sert l'Epic D, story « Reconstruire le site sans le CMS » (`docs/roadmap.md`). Il couvre
FR-107, FR-108 et FR-109, et produit la preuve de SC-011. Il vient maintenant parce que la
reconstruction s'éprouve « à la livraison, pas plus tard » (SC-011), qu'une instance témoin est en
service sur des comptes qui ne sont pas ceux de l'intégrateur, et que la story suivante, le dossier
d'instance, aura à décrire cette reconstruction.

## What Changes

- **Une procédure de reconstruction voyage avec les fichiers déposés.** La préparation du dépôt du
  client pose, à sa racine, un fichier qui dit à un tiers comment rebâtir le site depuis ce seul
  dépôt. Ce fichier ne nomme ni l'intégrateur ni aucun compte.
- **Le site se rebâtit sans aucun compte.** Une commande du dépôt produit le site public complet,
  images comprises, sous la forme de fichiers à servir tels quels, sans l'administration, sans base
  et sans connexion à la plateforme.
- **Le site reconstruit est le site publié, tel quel.** Ses pages sont celles de la construction
  ordinaire, formulaires de devis compris. L'envoi d'une demande est le seul geste d'un visiteur
  qui exige un serveur (FR-097) : servi sans lui, un formulaire s'affiche mais n'envoie rien, et le
  visiteur lit que sa demande n'a pas pu être envoyée. La procédure le dit, et dit que les
  coordonnées du site restent affichées sur chaque page. Elle décrit aussi ce que le formulaire
  envoie et la réponse qu'il attend : le tiers qui veut recevoir les demandes sait quoi écrire,
  et ce travail reste le sien.
- **La description de chaque image est garantie dans les fichiers déposés.** Chaque image publiée a
  déjà sa fiche (identité, nom d'origine, dimensions, description) ; un contrôle du produit le
  garde désormais.
- **L'épreuve de réversibilité est jouée.** Sur l'instance témoin, depuis un clone neuf de son
  dépôt et dans un environnement sans aucun compte, la procédure produit un site équivalent au
  site en ligne pour un visiteur. Sa sortie est gardée, datée.

Aucun changement cassant : la construction ordinaire du site, sa mise en ligne et l'administration
restent ce qu'elles sont.

## Capabilities

### New Capabilities
- `reconstruction-du-site` : la procédure déposée chez le client, la commande qui rebâtit le site
  public sans compte ni serveur, ce que devient un formulaire dans le site reconstruit, la
  garantie sur les fiches des images, et l'épreuve de réversibilité.

### Modified Capabilities

Aucune. La préparation du dépôt (`livraison-d-instance`) pose un fichier de plus à la racine, sans
qu'aucune de ses exigences ne change ; le site public ordinaire (`site-public`) et l'envoi d'une
demande (`demande-de-devis`) ne changent pas.

## Impact

- **Outil de livraison** : le geste de préparation pose le fichier de procédure, sur un dépôt vide
  comme sur un dépôt déjà préparé.
- **Construction du site** : une commande de plus, qui joue la construction ordinaire et n'en garde
  que les pages publiques. Aucun mode de construction nouveau, aucun changement du rendu.
- **Produit** : le texte de la procédure, un contrôle qui garde sa description de l'envoi d'accord
  avec le code, un contrôle sur les fiches des images, le banc des vrais dépôts étendu.
- **Documents** : le cahier de recette (épreuve de réversibilité), la procédure de livraison (le
  fichier posé), la feuille de route.
- **Instance témoin** : un accès en lecture à son dépôt, rouvert puis retiré par l'humain, ou une
  archive du dépôt transmise.
- **Hors périmètre** : le dossier d'instance et la passation à un tiers (FR-110 à FR-116, FR-119,
  SC-014) ; reconstruire l'administration ; héberger le site reconstruit chez un hébergeur donné.
