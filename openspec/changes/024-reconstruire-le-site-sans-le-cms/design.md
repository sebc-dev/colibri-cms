## Context

Motivation : voir `proposal.md` - Why. État du code, constaté :

- Le dépôt d'un client porte le code du site, `content/` (pages, réglages, formulaires, fiches
  d'images, marque de publication), le fichier d'instance, `VERSION`, et une branche `media` qui
  porte les octets des images publiées (ADR-0020).
- `npm run build` lance d'abord `scripts/recuperer-images-publiees.mjs`, qui extrait la branche
  `media` vers `./medias` sans clé, puis `astro build`. La sortie `dist/client` porte les pages
  publiques en fichiers ; le reste (administration, envoi d'une demande) part dans le Worker.
- Le site est bâti en sortie « serveur » avec l'adaptateur de la plateforme. Chaque formulaire public
  est dessiné par `src/render/Formulaire.astro`, qui connaît déjà deux modes, « actif » et
  « désactivé ».
- Chaque fiche de `content/medias/` porte déjà `id`, `nomOrigine`, `format`, `largeur`, `hauteur`
  et `description` : FR-108 est tenu, mais aucun contrôle ne le garde.
- La préparation (`depot`) compose l'arbre du dépôt depuis une étiquette du produit, en retire les
  exclusions (`docs/` en fait partie), garde `content/` et pose `instance.json` et `VERSION`.
- Le dépôt du client ne porte aucun fichier d'accueil : rien n'y dit comment le rebâtir.

Quatre points ont été arbitrés par l'humain ; ils sont consignés en D1, D2, D6 et D8, et ne sont
pas rouverts ici. D1 a été arbitré une seconde fois, après une première rédaction : le formulaire reste
tel qu'il est.

## Goals / Non-Goals

**Goals :**
- Une commande du dépôt du client produit le site public complet, images comprises, sans compte,
  sans clé et sans connexion à la plateforme.
- Le site reconstruit est le site publié, tel quel : aucun rendu propre à la reconstruction.
- La procédure qui le dit voyage avec les fichiers déposés, et se suit sans le dépôt du produit.
- L'épreuve SC-011 est jouée sur l'instance témoin, dans un environnement neuf.

**Non-Goals :**
- Reconstruire l'administration, la base, les brouillons ou les demandes : le site reconstruit est
  le site publié, rien d'autre.
- Héberger le site reconstruit : la procédure s'arrête à un dossier de fichiers qui se servent tels
  quels, et dit comment le vérifier sur son poste.
- Le dossier d'instance et la passation (SC-014).
- L'identité binaire avec le site en ligne (SC-011 ne l'exige pas).

## Decisions

**D1 — Dans le site reconstruit, le formulaire reste tel qu'il est (arbitré).**
L'envoi d'une demande est le seul geste qui exige un serveur (FR-097). Le site reconstruit garde
chaque formulaire de devis : servi sans rien qui reçoive la demande, le formulaire s'affiche, et
l'envoi échoue avec le message déjà prévu par le produit (« Votre demande n'a pas pu être envoyée.
Votre saisie est conservée… »). La procédure le dit au tiers, et lui dit que les coordonnées du
site figurent sur chaque page. Écarté par l'humain : remplacer le formulaire par les coordonnées,
qui demandait un mode de construction de plus et faisait diverger le site reconstruit du site en
ligne. Conséquence : aucun rendu nouveau, aucun réglage de construction, et aucun ADR à écrire pour
ce change. Rendre le formulaire à nouveau utile demande du travail au tiers ; ce travail n'est pas
fourni (voir D8).

**D2 — La procédure est un fichier posé à la racine du dépôt par la préparation (arbitré).**
Nom retenu : `RECONSTRUIRE.md`. Sa source vit dans le produit sous `docs/`, que la préparation
exclut déjà : elle n'existe donc ni à la racine du produit, ni en double chez le client. La
préparation la lit dans l'étiquette désignée et la pose à la racine de l'arbre composé, au même
endroit et au même moment que `VERSION`, sur un dépôt vide comme sur un dépôt déjà préparé. Le
fichier est le même pour tous les clients ; il ne nomme ni l'intégrateur ni un compte, et passe
donc le contrôle d'instance. Écarté : un fichier du produit livré tel quel, présent aussi à la
racine du produit où il n'a pas de sens.

**D3 — La reconstruction est la construction ordinaire, dont on ne garde que les pages publiques.**
Une commande `npm run reconstruire` joue la récupération des images puis la construction du site,
telles qu'elles sont, et copie le seul dossier des pages publiques vers un dossier de sortie nommé
par la procédure. Rien du Worker n'y entre : ni l'administration, ni la réception d'une demande.
Écarté : un générateur à part ou un mode de construction propre, qui feraient diverger le rendu du
site reconstruit de celui du site en ligne, alors que SC-011 demande le même rendu.

**D4 — Aucune frontière de zone n'est touchée.**
La commande est un script du dépôt, comme `scripts/recuperer-images-publiees.mjs`. Le gabarit du
site, le rendu des emplacements et le noyau ne changent pas. Aucune lecture nouvelle
d'`instance.json` (I19), aucune route serveur nouvelle sur le public (FR-097).

**D5 — La reconstruction refuse plutôt que de produire un site incomplet.**
Les refus existants de la construction sont gardés : image posée sans octets, formulaire
introuvable ou sans réponse possible. La récupération des images échoue déjà explicitement quand
le dépôt est injoignable et qu'aucune branche locale n'existe ; un clone complet du dépôt du client
porte la branche, la procédure le dit.

**D6 — L'épreuve se joue sur l'instance témoin, dans un environnement neuf (arbitré).**
Environnement neuf : un conteneur ou un compte de poste vierge, avec git et la version de Node que
la procédure nomme, sans le dépôt du produit, sans `wrangler` connecté, sans variable de compte. Le
dépôt témoin y arrive par un clone, après un accès en lecture rouvert puis retiré par l'humain, ou
par une archive qu'il transmet. La comparaison au site en ligne reprend la méthode du § 53 du
cahier de recette : texte visible de chaque page, et pour chaque image sa description, ses
dimensions et son emplacement ; s'y ajoute une comparaison du rendu au navigateur, à largeur égale.
Aucun écart de contenu n'est attendu ; l'épreuve constate aussi ce que lit un visiteur qui envoie
un formulaire du site reconstruit.

**D7 — FR-108 est gardé par un contrôle, pas reconstruit.**
Un test juge les fiches du contenu de départ, et le banc des vrais dépôts juge qu'une image
publiée a sa fiche complète et ses octets sous la même identité sur la branche des images.

**D8 — La procédure décrit l'envoi d'une demande, sans fournir de quoi le recevoir (arbitré).**
Le formulaire envoie, vers `/api/public/demandes` du site qui le sert, un JSON de quatre
renseignements (`formulaire`, `page`, `valeurs`, `totalAffiche`), et lit la réponse : un succès
confirme l'envoi ; 400 avec la liste des champs les désigne ; 409 dit que le formulaire a changé ;
429 dit que la limite est atteinte ; toute autre réponse montre l'échec. La procédure le décrit dans
un paragraphe, et dit que ce qui recevra les demandes doit vérifier ce qu'il reçoit et limiter les
envois répétés. Un test lit la source de la procédure et le script d'envoi
(`src/render/formulaire/module.ts`) : l'adresse, les quatre noms et les réponses reconnues doivent
s'accorder. Écarté : fournir un serveur de réception, qui se réécrit hors de la plateforme, exige un
compte chez un fournisseur d'e-mail et ajoute un programme à maintenir ; faire écrire l'e-mail par le
visiteur ou afficher les coordonnées à la place, qui demandent un mode de construction de plus (D1).

## Architecture

Éléments du modèle LikeC4 touchés :

- `colibri-cms.worker.platform` : la logique décidable de la préparation gagne le fichier posé.
- `colibri-cms.contenu` : lu comme aujourd'hui, sans changement.

`colibri-cms.worker.site` et `colibri-cms.worker.render` ne sont pas touchés. Aucune relation
nouvelle. Le script de livraison et la commande de reconstruction sont hors modèle, comme
`scripts/livraison.mjs` aujourd'hui. Le modèle n'est pas modifié par ce change.

## Risks / Trade-offs

- [Les dépendances ne sont pas dans le dépôt : `npm ci` les prend au registre public] → La
  procédure le dit ; le fichier de verrou fixe les versions exactes. « Depuis les seuls objets du
  client » s'entend hors outils et bibliothèques publics. L'épreuve note la date et les versions.
- [Un visiteur du site reconstruit remplit un formulaire qui n'envoie rien] → Choix assumé (D1) : le
  message d'échec du produit le lui dit, sa saisie est conservée, et les coordonnées du site sont
  sur la page. La procédure prévient le tiers, qui peut retirer la page ou brancher un serveur, et
  lui décrit ce que ce serveur recevra (D8).
- [La description de l'envoi vieillit quand le formulaire change] → Un test la compare au script
  d'envoi (D8) ; elle est remplacée chez le client à chaque passage de version.
- [L'envoi tenté part vers l'hébergeur du site reconstruit] → C'est une requête vers le même site,
  que cet hébergeur peut journaliser ; la procédure le dit. Aucun tiers ne la reçoit.
- [La procédure déposée vieillit moins vite que le code] → Elle est lue dans l'étiquette posée, et
  remplacée à chaque passage de version ; le banc joue la commande qu'elle cite.
- [L'adaptateur de la plateforme pourrait exiger un compte à la construction] → À constater au
  premier ticket, sur un poste sans connexion ; la CI bâtit déjà sans compte. Si une exigence
  apparaît, elle se traite avant d'aller plus loin, par un ADR si elle est structurante.
- [L'instance témoin n'a qu'un petit contenu] → L'épreuve le dit dans sa sortie ; le banc couvre un
  site jetable plus garni (images, galerie, formulaires).
- [Un tiers attend un site « en ligne », pas un dossier] → La procédure dit où s'arrête la
  reconstruction, et que tout hébergeur de fichiers convient.

## Migration Plan

Aucune migration de données. Le fichier de procédure arrive chez un client déjà livré au prochain
passage de version (chapitre « Passer à une nouvelle version » de `docs/livraison.md`), qui exige
une étiquette nouvelle. L'instance témoin le reçoit ainsi avant l'épreuve. Retour arrière : la
préparation d'une version suivante retire le fichier si le produit ne le porte plus.

## Open Questions

- Le nom du dossier de sortie et celui de la commande sont à fixer au premier ticket ; la procédure
  les cite, donc ils ne changent plus ensuite sans elle.
- L'épreuve demande-t-elle une étiquette `v0.3.0`, ou une étiquette de correction ? À dire par
  l'humain quand il la pose, comme pour `v0.2.0`.
- Faut-il que la procédure couvre aussi une reconstruction hors réseau, depuis une archive du dépôt
  et un cache des dépendances ? Non retenu ici ; à rouvrir avec le dossier d'instance.
