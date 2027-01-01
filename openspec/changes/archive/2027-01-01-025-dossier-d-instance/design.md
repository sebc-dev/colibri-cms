## Context

Motivation : voir `proposal.md` - Why. État du produit, lu dans le dépôt le 2026-12-26 :

- **Ce qui existe pour l'intégrateur.** `docs/livraison.md` donne la mise en service et le passage
  de version, session par session. L'outil `scripts/livraison.mjs` porte cinq gestes (`depot`,
  `controler`, `base`, `semer`, `inventaire`) ; il est déposé dans le dépôt du client avec le reste
  du code. L'inventaire de livraison liste déjà chaque clé, chaque liaison et chaque personne qui a
  accès, sans valeur, avec deux colonnes laissées à la main : « au nom de » et « où la valeur est
  rangée ».
- **Ce que le dépôt du client porte déjà.** `RECONSTRUIRE.md` à sa racine (change 024), le code, le
  contenu publié, la branche des images, `instance.json`. Il ne porte pas `docs/`.
- **Ce qui manque.** Un texte pour un tiers qui n'a que les accès du client ; une procédure de
  publication ; une procédure de réétablissement. Le geste `semer` refuse dès qu'une autre adresse
  est autorisée (« Une autre adresse est déjà autorisée sur cette instance ») : rien n'outille le
  cas où la boîte et le code de secours sont perdus tous les deux.
- **La base.** `adresses_autorisees` (une ligne), `sessions`, `codes_connexion`, `code_de_secours`
  (une ligne, une empreinte, jamais le code, ADR-0032), `remplacement_adresse` et
  `codes_remplacement` (ADR-0033). Les codes ne partent que vers une adresse de destination
  vérifiée du compte de la plateforme (ADR-0002, ADR-0033).
- **L'administration.** « Code de secours » et « Adresse e-mail » s'atteignent par deux liens en bas
  de l'écran Réglages (`src/pages/admin/reglages.astro`), pas par le menu des cinq rubriques.
- **Arbitrages de l'humain du 2026-12-26.** Un modèle commun plus une fiche à remplir ; une
  documentation commune, sans donnée sensible, dans l'administration ; l'épreuve de passation jouée
  dans ce change, sur le texte brut ; le réétablissement par commandes écrites maintenant, par un
  geste outillé plus tard ; la mise en forme du dossier hors de ce change.
- **Arbitrage de l'humain du 2026-12-28.** L'instance témoin n'est plus en service : son nom de
  domaine a été repris. L'épreuve de passation se joue sur le serveur de recette
  (`colibri.sebc.dev`). Une épreuve en local a été écartée : presque tous les gestes des procédures
  se font dans les consoles de la plateforme et du dépôt.
- **Second arbitrage de l'humain du 2026-12-28.** Le dossier ne demande plus où un identifiant est
  rangé. Où le client range ses mots de passe, ses clés et son code de secours relève de lui seul :
  l'intégrateur n'a ni à le demander ni à l'inscrire. La fiche ne garde que ce que la livraison
  sait et que le client risque d'oublier : l'adresse du site, les comptes et leur titulaire, les
  comptes qui dépendent de la boîte de l'éditrice. FR-110 et FR-112 de `docs/vision.md` sont
  réécrites dans ce sens.
- **Troisième arbitrage de l'humain du 2026-12-28**, à la lecture de la fiche révisée. La fiche
  s'adresse au client : elle perd son introduction, qui parlait à la personne qui la remplit. Elle
  demande l'adresse du site et celle de l'administration, chacune en entier, plutôt que « cette
  adresse suivie de `/admin` ». Sa section sur la récupération dit pourquoi elle pose sa question,
  la pose pour trois comptes et non quatre, et nomme « la boîte de l'adresse autorisée » plutôt que
  « la boîte e-mail de l'éditrice ».

## Goals / Non-Goals

**Goals :**
- Un modèle de dossier en texte brut, versionné avec le produit, que l'humain met en forme ensuite
  sans en changer un geste.
- Une fiche d'instance réduite à ce que la livraison sait et que le client risque d'oublier : ses
  comptes, leurs titulaires, et ce qui dépend de la boîte de l'éditrice.
- Des procédures que des contrôles du produit gardent d'accord avec le code : commandes du
  réétablissement, mots de la publication, absence d'identifiant de l'intégrateur.
- Un écran « Aide » statique, sans donnée d'instance, sans dépendance neuve.
- Une épreuve de passation jouable sur le serveur de recette sans y perdre de contenu.

**Non-Goals :**
- La mise en forme du dossier (charte de l'intégrateur, PDF, impression).
- Un geste outillé de réétablissement (prévu après les premiers clients).
- Le dépôt automatique du dossier chez le client par l'outil de livraison.
- Une aide contextuelle par écran, une recherche, ou une aide éditable par l'éditrice.
- Toute donnée d'instance dans l'administration.

## Decisions

**D1 — Le modèle vit dans `docs/dossier-d-instance/`, un fichier Markdown par partie.**
`README.md` (ce qu'est le dossier, à qui il s'adresse, l'ordre des parties), `fiche-d-instance.md`,
`redeploiement.md`, `publication.md`, `reconstruction.md`, `reetablissement.md`. Markdown simple :
titres, listes numérotées, tableaux, blocs de commandes ; aucune mise en page. Pourquoi : c'est la
matière que l'humain habillera, et `docs/` est déjà le lieu des procédures (`livraison.md`,
`RECONSTRUIRE.md`). Écarté : un seul fichier (les contrôles visent des parties distinctes) ; un
gabarit HTML (ce serait déjà de la mise en forme).

**D2 — Le dossier n'est pas déposé dans le dépôt du client.** Le dépôt du client ne reçoit pas
`docs/`, et la fiche remplie porte les comptes du client et leurs titulaires : elle ne va dans
aucun dépôt (même règle que l'inventaire, `livraison-d-instance`). Le dossier est remis au client à
la livraison ; il le garde dans un espace à lui, et l'écran « Aide » dit à l'éditrice qu'il existe.
`docs/livraison.md` porte ce geste, après l'inventaire. Écarté : le poser par `depot` comme
`RECONSTRUIRE.md` — le dépôt est lisible de tout collaborateur, et l'humain veut un document mis en
forme.

**D3 — La fiche ne recense que les comptes.** Elle porte l'adresse du site et celle de
l'administration, écrites en entier, la table des comptes et de leurs titulaires, et la liste des
comptes qui se récupèrent par la boîte de l'adresse autorisée, précédée de la raison de la
question. Elle n'a pas d'introduction : rien n'y parle à la personne qui la remplit (troisième
arbitrage du 2026-12-28). Elle ne demande aucun lieu de rangement : ni clé, ni mot de passe, ni
code de secours (second arbitrage du 2026-12-28). Les procédures ne renvoient plus à un lieu que la fiche
désignerait : une clé posée dans la plateforme n'est gardée nulle part ailleurs, et l'éditrice
range son code de secours où elle l'entend. Le contrôle qui exigeait une ligne par clé de
l'inventaire est retiré ; un contrôle refuse le retour d'une demande de lieu de rangement, dans la
fiche comme dans les procédures. Écarté : sortir la fiche du dossier pour en faire une annexe à
part — sans les rangements, elle ne porte plus que des noms de comptes, et la séparer demanderait
de restructurer le modèle pour peu de gain. Écarté aussi : garder une ligne « mot de passe de
chaque compte » — un repreneur n'entre pas par un mot de passe lu, le client l'invite.

**D4 — Le redéploiement se décrit en trois situations, et réemploie les gestes existants.**
(1) Relancer la mise en ligne : dans le compte de la plateforme du client, relancer la dernière
construction. (2) Remplacer une clé : les gestes 3 et 4 de `docs/livraison.md`, récrits pour une
session du client seule ; c'est ici qu'entre la consigne de `docs/security.md` (clé du dépôt retirée
après un an sans usage, message lu par l'éditrice, remède). (3) Refaire le raccordement et la base :
gestes 3 à 5 de la livraison, avec `base` et `semer` joués depuis un clone du dépôt du client, où
l'outil est déjà déposé. Aucun geste neuf dans l'outil. Écarté : renvoyer à `docs/livraison.md` — le
tiers n'a pas le dépôt du produit, et ce texte suppose l'intégrateur.

**D5 — La procédure de publication a un seul texte, tenu par un contrôle.** Le texte de référence
est celui de l'écran « Aide » (D7). `docs/dossier-d-instance/publication.md` en est la copie en
Markdown ; un test compare les deux, texte visible contre texte visible, et échoue s'ils divergent.
Même patron que le change 024, qui garde `RECONSTRUIRE.md` d'accord avec le formulaire. Écarté :
rendre le Markdown dans l'administration — le HTML brut est confiné au rendu des emplacements
(invariant `I5`), et il faudrait une relation `admin → render` que la matrice de `I1` ne prévoit pas.

**D6 — Le réétablissement est une suite de commandes sur la base, jouées dans la console du compte
de la plateforme.** Ordre des gestes : ajouter la nouvelle adresse comme adresse de destination et
la faire vérifier ; jouer le bloc de commandes ; l'éditrice se connecte par la nouvelle adresse et
crée son code de secours sur l'écran « Code de secours ». Le bloc, tel qu'il sera écrit dans
`reetablissement.md` :

```sql
delete from sessions;
delete from codes_connexion;
delete from code_de_secours;
delete from remplacement_adresse;
delete from codes_remplacement;
delete from adresses_autorisees;
insert into adresses_autorisees (adresse) values ('<nouvelle adresse>');
```

Aucun terminal, aucun outil à installer, aucune clé créée. Le code de secours n'est gardé qu'en
empreinte : le bloc la retire, rien ne permet de retrouver le code (FR-119, ADR-0032). Un test
extrait ce bloc du fichier, le joue sur la base de test, puis exerce les vraies routes : la demande
de code aboutit pour la nouvelle adresse, pas pour l'ancienne ; une session ouverte avant est
refusée ; l'ancien code de secours est refusé. Le test échoue aussi si une migration ajoute une
table d'authentification que le bloc ignore (liste tenue dans le test, à compléter à la main).
L'invariant `I20` ne s'applique pas : il vise les fichiers de `migrations/`, pas une procédure.
Écarté pour ce change, retenu pour plus tard : un geste de l'outil. Le jour où il existe, le bloc
est remplacé par une commande et le test suit.

**D7 — L'écran « Aide » est une page statique de l'administration.** Route
`src/pages/admin/aide.astro`, derrière le garde de session (`I6`), rendue par un gabarit sous
`src/admin/` sans directive `client:*` (`I4`), sans lecture de la base ni d'`instance.json`
(`I8`, `I19`). Son texte est écrit dans le gabarit, en HTML simple. Un lien « Aide » s'ajoute en
bas de l'écran Réglages, à côté des deux liens existants : le menu des cinq rubriques ne change pas.
L'écran ne porte que ce qui s'adresse à l'éditrice ; FR-117 exclut les trois procédures du tiers.
Écarté : une sixième rubrique (elle modifierait `mise-en-page-administration` pour un écran lu
rarement) ; une aide hors session (elle n'apporte rien à qui ne peut pas entrer : l'écran de
connexion mène déjà au code de secours).

**D8 — Le contrôle des mots.** Les tests d'intégration portent déjà des contrôles FR-117 par écran.
L'écran « Aide » et `publication.md` reçoivent le leur, sur une liste de termes de développeur
écrite dans le test. Le modèle entier reçoit un contrôle d'absence des identifiants de
l'intégrateur, par le même jugement que `controler --proscrire`, et un contrôle d'absence de toute
valeur de la forme d'une clé.

**D9 — L'épreuve de passation réemploie le cadre de l'épreuve de réversibilité, sauf le lieu.**
Serveur de recette, et non l'instance témoin (arbitrage du 2026-12-28) ; session des comptes de la
recette ouverte par l'humain, tiers joué par Claude dans un environnement neuf, écart consigné sans
retouche, sortie datée hors des dépôts (§ 54 du cahier comme modèle). Elle joue : la lecture de la
fiche remplie pour la recette ; la situation 1 du redéploiement ; la situation 2 pour la clé du
dépôt ; une publication ; le réétablissement vers une seconde adresse, puis le retour à l'adresse
d'origine par la même procédure. Elle ne joue pas la situation 3 (voir Open Questions). Les comptes
de la recette sont ceux de l'intégrateur : l'épreuve prouve que le dossier suffit aux gestes, pas
que des comptes étrangers à l'intégrateur y suffisent. La révocation (§ 51) a établi sur le témoin
que l'instance tourne et se publie sans aucun accès de l'intégrateur ; les gestes du dossier joués
depuis de tels comptes restent non éprouvés.

**Conformité.** Aucun ADR accepté n'est contredit : ADR-0032 (le code n'est jamais lu ni transmis),
ADR-0033 (adresse de destination vérifiée avant tout envoi), ADR-0034 et `I8` (aucune valeur
d'instance hors d'`instance.json`), ADR-0035 (la mise en ligne s'exécute dans le compte du client),
ADR-0021 (clé du dépôt), ADR-0006 et `I4` (administration rendue par le serveur). Aucune décision
structurante nouvelle : pas d'ADR proposé. Le futur geste outillé de réétablissement en demandera
peut-être un.

## Architecture

**Éléments touchés (FQN) :**
- `colibri-cms.worker.routes` — la route de l'écran « Aide » (`src/pages/admin/aide.astro`) et le
  lien ajouté à l'écran Réglages.
- `colibri-cms.worker.admin` — le gabarit de l'écran « Aide ».
- `colibri-cms.worker.platform` — le garde de session, importé par la route neuve, sans changement.

Le modèle de dossier (`docs/dossier-d-instance/`) et ses contrôles (`tests/`) ne sont rattachés à
aucun élément du modèle.

**Relations ajoutées / retirées :** aucune. La route emploie `routes → admin` et
`routes → platform`, qui existent déjà. Aucun fichier `.c4` n'est édité.

## Risks / Trade-offs

- [Des commandes tapées à la main sur la base en service] → le bloc est court, joué d'un seul
  tenant, gardé par un test, et éprouvé sur le serveur de recette dans les deux sens. La procédure
  dit de le copier tel quel et de ne changer que l'adresse. Le geste outillé le remplacera.
- [L'épreuve se joue sur les comptes de l'intégrateur] → elle ne prouve pas la reprise depuis des
  comptes qui lui sont étrangers ; le cahier le dit.
- [L'épreuve dérange la recette : sessions fermées, code de secours et adresse autorisée effacés,
  clé du dépôt remplacée] → tout se rétablit par les mêmes procédures ; l'épreuve finit par le
  retour à l'adresse d'origine, et l'humain recrée le code de secours.
- [Une adresse saisie avec une majuscule ou une espace ne correspond pas à ce que l'éditrice tape]
  → la procédure demande l'adresse en minuscules, sans espace ; le ticket vérifie comment `semer`
  et la connexion comparent les adresses, et aligne le texte.
- [La situation 3 du redéploiement n'est pas éprouvée] → elle ne réemploie que des gestes déjà
  éprouvés à la livraison (changes 020 à 022), et le dossier dit qu'elle n'a pas été rejouée par un
  tiers. Voir Open Questions.
- [La mise en forme retire ou réécrit un geste] → la règle est écrite dans `README.md` du modèle ;
  le texte brut reste la référence versionnée, et c'est lui que l'épreuve a prouvé.
- [L'écran « Aide » vieillit quand un écran change] → le contrôle D5 ne garde que la publication ;
  les autres paragraphes renvoient aux écrans par leur nom, que les tests de ces écrans gardent déjà.
- [La fiche remplie traîne sur le poste de l'intégrateur] → la livraison fait retirer le dossier
  rempli après remise, comme elle fait purger les historiques.
- [Le client ne sait plus où sont ses accès] → c'est sa responsabilité, et la fiche le dit. Rien
  de ce qu'il peut perdre n'est irremplaçable : une clé se remplace (situation 2 du redéploiement),
  le code de secours se réétablit, et un mot de passe se retrouve par la récupération du compte,
  dont la fiche dit si elle dépend de la boîte de l'éditrice.
- [L'écran « Aide » n'a pas de FR dans la vision] → dit dans le proposal ; l'humain complète
  `docs/vision.md` hors de ce change.

## Migration Plan

Aucune migration de base. Une instance déjà livrée reçoit l'écran « Aide » au prochain passage de
version. Son dossier se remplit à la main, depuis son inventaire de livraison. Pour l'épreuve, la
fiche du serveur de recette est remplie à la main : c'est son premier geste. Retour arrière :
retirer la route et le lien ; le modèle de dossier n'a aucun effet sur une instance en service.

## Open Questions

- **Faut-il éprouver la situation 3 du redéploiement (raccordement et base refaits) ?** Elle
  demande de détruire puis de refaire le Worker et la base de l'instance éprouvée. Le design ne la
  joue pas. La décision se prend à la décomposition en tickets : elle n'ajoute qu'un cas à
  l'épreuve et ne change ni les specs ni l'approche.
