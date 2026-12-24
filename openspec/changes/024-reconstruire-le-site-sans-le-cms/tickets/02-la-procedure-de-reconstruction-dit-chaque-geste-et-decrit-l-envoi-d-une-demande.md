# 02 — La procédure de reconstruction dit chaque geste et décrit l'envoi d'une demande

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `docs/RECONSTRUIRE.md`, `tests/unit/procedure-de-reconstruction.test.ts`

## Ce que ça livre

Le jour où un client veut partir, un tiers doit pouvoir rebâtir son site sans l'intégrateur. La
commande existe depuis le ticket 01, mais rien ne dit à ce tiers quoi installer, quoi lancer, ni ce
que le site reconstruit ne fait pas.

Après ce ticket, le produit porte le texte de la procédure de reconstruction, et un test garde sa
description de l'envoi d'une demande d'accord avec le code du formulaire.

**Ce que ce ticket livre :**

- Le texte de la procédure, écrit pour un tiers qui ne connaît ni le produit ni l'intégrateur. Il
  donne, dans l'ordre, chaque geste qui mène du dépôt du client au site rebâti : les outils à
  installer et leur version (`git`, Node à la version que le dépôt déclare), le clone complet du
  dépôt, branche des images comprise, `npm ci`, `npm run reconstruire`, puis la façon de vérifier
  sur son poste le dossier `site-reconstruit/`.
- Il dit où s'arrête la reconstruction : un dossier de fichiers que tout hébergeur de fichiers
  sait servir. Il dit que `npm ci` prend les bibliothèques au registre public, aux versions que le
  fichier de verrou fixe.
- Il dit ce que le site reconstruit ne fait pas : aucune administration ; un formulaire de devis
  s'y affiche mais n'envoie aucune demande tant qu'aucun serveur ne la reçoit ; les coordonnées du
  site restent affichées sur chaque page. Il dit que l'envoi tenté part vers l'hébergeur du site
  reconstruit, qui peut le journaliser, et que le tiers peut retirer la page ou brancher de quoi
  recevoir les demandes.
- Il décrit l'envoi tel que la page le fait : l'adresse visée, les quatre renseignements envoyés,
  et la réponse qui fait lire au visiteur que sa demande est envoyée, qu'un champ est refusé, que
  le formulaire a changé, que la limite d'envois est atteinte, ou que l'envoi a échoué.
- Il dit que recevoir les demandes reste à écrire par le tiers, et que ce qu'il écrit doit vérifier
  ce qu'il reçoit et limiter les envois répétés.
- Un test lit le texte de la procédure et le script d'envoi du formulaire : il échoue dès que
  l'adresse, un nom de renseignement ou une réponse reconnue diffère de l'un à l'autre.

**État du code.** Le script d'envoi (`src/render/formulaire/module.ts`) envoie vers
`/api/public/demandes` du site qui le sert un JSON de quatre renseignements (`formulaire`, `page`,
`valeurs`, `totalAffiche`), puis lit la réponse : un succès confirme l'envoi ; 400 avec la liste
des champs les désigne ; 409 dit que le formulaire a changé ; 429 dit que la limite est atteinte ;
toute autre réponse montre l'échec. `package.json` déclare la version de Node exigée. La commande
`npm run reconstruire` et le dossier `site-reconstruit/` existent depuis le ticket 01.

**Décisions à respecter.**

- Le texte vit sous `docs/`, que la préparation du dépôt du client exclut déjà : il n'existe donc
  pas à la racine du produit. Son dépôt chez le client est le ticket 03.
- Le texte est le même pour tous les clients. Il ne nomme ni l'intégrateur, ni un compte, ni un
  client, ni un hébergeur.
- Il ne cite que `git`, Node et `npm`. Aucun geste n'exige un compte de plateforme, une clé, une
  session de l'administration ni l'intervention de l'intégrateur.
- Il ne fournit rien qui reçoive une demande : ni programme, ni exemple de serveur.
- Il s'adresse à un technicien tiers, pas à l'éditrice : la règle « aucun terme de développeur »
  ne s'y applique pas. Il reste en phrases simples.
- Le mode de vérification a été arbitré par l'humain : test d'abord, un test par critère. Le test
  d'accord est écrit avant le texte. Chaque critère de rédaction reçoit un test sur un fait
  vérifiable dans le texte (les seules commandes citées, l'absence de tout geste de compte ou
  d'administration, la présence des passages exigés). La qualité de la rédaction se juge à la
  relecture de la PR, pas par ces tests.
- Le test d'accord lit le script d'envoi lui-même, pas une copie de ses valeurs : c'est le
  changement du code qui doit le faire échouer.

**Hors périmètre.** Poser le fichier dans le dépôt du client (03). Un serveur de réception des
demandes. Une reconstruction hors réseau, depuis une archive et un cache des bibliothèques. Le
dossier d'instance et la passation à un tiers.

**Références.** `design.md` (D1, D2, D8), `test-plan.md` et `security-review.md` (menaces 1, 2, 6
et 7) du change.

## Critères

- [x] Quand on lit la procédure de reconstruction, chaque geste ne demande que le dépôt du client et des outils que la procédure nomme, sans compte, sans clé et sans passage par l'administration   (SC-02a)
- [x] Quand on lit la procédure de reconstruction, elle dit que le site reconstruit n'offre aucune administration, qu'un formulaire de devis s'y affiche mais n'envoie aucune demande tant qu'aucun serveur ne le reçoit, et que les coordonnées du site restent affichées sur chaque page   (SC-02b)
- [x] Quand on lit la procédure de reconstruction, elle donne l'adresse que le formulaire vise, les renseignements qu'il envoie, et la réponse qui fait lire au visiteur que sa demande est envoyée, qu'un champ est refusé, que le formulaire a changé, que la limite d'envois est atteinte ou que l'envoi a échoué   (SC-02c)
- [x] Quand l'adresse visée, le nom d'un renseignement envoyé ou une réponse reconnue change dans le formulaire du site, un contrôle du produit échoue tant que la procédure ne dit pas la même chose   (SC-02d)
- [x] Quand on lit la procédure de reconstruction, elle dit que recevoir les demandes reste à écrire par le tiers, et que ce qu'il écrit doit vérifier ce qu'il reçoit et limiter les envois répétés   (SC-02e)
