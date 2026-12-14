# Décisions figées — index et correspondance des numérotations

> **Ce fichier n'est pas un ADR.** Il se modifie ; les ADR, non. Il existe pour une raison
> précise : **deux espaces de numérotation cohabitent dans ce dépôt**, et sans cette table un
> renvoi se lit de travers.

## Pourquoi deux espaces

Les ADR du cycle `1.x` sont archivés dans [`docs/legacy/1.x/adr/`](../legacy/1.x/adr/) avec leurs numéros
d'origine. La reprise vers `2.x` a tranché que **cette numérotation ne survit pas** : chaque
décision promue reçoit un `NNNN` neuf, attribué dans l'ordre croissant des numéros 1.x.

Le corps de chaque ADR promu est repris **verbatim**. Il cite donc les autres décisions **par
leur numéro 1.x** — c'est voulu, un ADR ne se réécrit pas pour suivre une renumérotation. La
règle de lecture tient en une ligne :

> **Un `ADR-00NN` cité DANS le corps d'un ADR promu désigne le numéro 1.x.**
> Le numéro 2.x est celui du nom de fichier.

Cette règle vaut pour les ADR promus du cycle 1.x : 0001–0008, 0019–0025, 0028–0029, 0031–0032, puis 0035. À partir de
0019, chaque renvoi à l'ancien cycle porte en plus la mention « (1.x) » dans son libellé
(`ADR-0015 (1.x)`) : il se lit sans la règle. Dans le texte qu'un amendement ou un complément de
promotion ajoute — les points marqués *(amendé)* ou *(ajouté)* —, un numéro sans mention est un
numéro 2.x. Les ADR nés en 2.x (0009–0018, 0026, 0027, 0030, 0033, 0034, 0036, 0037) citent des numéros 2.x.

## Correspondance

| 2.x | 1.x | Décision |
|---|---|---|
| [0001](./0001-auth-implementation-maison-sur-d1.md) | 0006 | Authentification maison sur D1, quatre mécanismes |
| [0002](./0002-acheminement-email-routing-send-email.md) | 0009 | Acheminement par Email Routing, courriel inerte — **sa conséquence « une destination vérifiée ne se remplace pas depuis le produit » est levée par [0033](./0033-remplacement-de-l-adresse-autorisee-par-l-api-des-adresses-de-destination.md)** |
| [0003](./0003-tests-vitest-dans-workerd.md) | 0013 | Tests — Vitest dans `workerd`, Playwright pour les parcours — **remplacé par [0014](./0014-oracle-workerd-integration-vitest-plugin.md)** |
| [0004](./0004-en-tetes-de-reponse-deux-porteurs.md) | 0015 | En-têtes de réponse — deux porteurs — **sa clause Turnstile est levée par [0028](./0028-anti-abus-compteur-de-frequence-en-d1-sans-turnstile.md)** |
| [0005](./0005-configuration-d-instance-quatre-lieux.md) | 0020 | Configuration d'instance — quatre lieux — **ses deux clés Turnstile n'existent plus depuis [0028](./0028-anti-abus-compteur-de-frequence-en-d1-sans-turnstile.md)** |
| [0006](./0006-administration-sans-directive-client.md) | 0024 | Administration sans directive `client:*` — **l'exception « hors Turnstile » est sans objet depuis [0028](./0028-anti-abus-compteur-de-frequence-en-d1-sans-turnstile.md)** |
| [0007](./0007-garde-de-session-par-import-et-surface-publique-close.md) | 0026 | Garde de session par l'import, surface publique close |
| [0008](./0008-en-tetes-d-administration-poses-par-un-middleware.md) | — | En-têtes d'administration posés par un middleware |
| [0009](./0009-base-de-composants-des-ilots-shadcn-svelte.md) | — | Base de composants des îlots d'administration — shadcn-svelte |
| [0010](./0010-csp-admin-styles-inline-style-src-attr.md) | — | CSP admin : styles inline via style-src-attr |
| [0011](./0011-anti-forgerie-des-ecritures-admin-samesite-strict.md) | — | Anti-forgerie des écritures admin : SameSite=Strict |
| [0012](./0012-declaration-des-emplacements-editables.md) | — | Déclaration des pages et emplacements éditables |
| [0013](./0013-profondeur-des-tests-mesuree-par-la-mutation.md) | — | Profondeur des tests — la mutation, pas la couverture |
| [0014](./0014-oracle-workerd-integration-vitest-plugin.md) | — | Tests — l'oracle reste `workerd` ; l'intégration se nomme `@cloudflare/vitest-plugin` (remplace [0003](./0003-tests-vitest-dans-workerd.md)) |
| [0015](./0015-tokens-colibri-theme-de-l-administration.md) | — | Les tokens Colibri deviennent le thème de l'administration — clair seul, polices à part |
| [0016](./0016-polices-de-l-administration-servies-en-meme-origine.md) | — | Polices de l'administration servies en même origine, par les paquets `@fontsource` |
| [0017](./0017-declaration-des-reglages-transverses.md) | — | Déclaration des réglages transverses — `content/reglages/`, lue par `core/` |
| [0018](./0018-declaration-des-formulaires-de-devis.md) | — | Déclaration des formulaires de devis — `content/formulaires/<id>/`, prix en centimes, lue par `core/` |
| [0019](./0019-magasin-d1-brouillons-etat-publie-et-demandes.md) | 0003 | Magasin — D1 porte les brouillons, l'état publié et les demandes ; le dépôt reçoit la copie publiée |
| [0020](./0020-medias-deux-magasins-un-par-etat.md) | 0004 | Médias — deux magasins, un par état — **amendé** : octets gardés en D1 jusqu'à la mise en ligne, `media` réécrite en un commit sans parent |
| [0021](./0021-forge-github-api-git-data-jeton-a-portee-fine.md) | 0005 | Forge — GitHub, API REST *git data*, avance rapide obligatoire, jeton à une seule permission — **amendé** : réécriture de `media`, médias déposés en plusieurs requêtes, Cron posé par la livraison |
| [0022](./0022-format-du-contenu-un-repertoire-par-objet.md) | 0007 | Format du contenu déposé — un répertoire par objet — **complété** : la fiche d'image `content/medias/<id>.json` |
| [0023](./0023-serialisation-des-publications-et-constat-de-mise-en-ligne.md) | 0017 | Sérialisation des publications et constat de mise en ligne — **amendé** : une marque de publication empaquetée remplace l'empreinte exposée ; passes sur un instantané |
| [0024](./0024-rendu-partage-par-le-publie-et-l-apercu.md) | 0023 | Rendu partagé par le publié et l'aperçu — un point d'entrée unique, deux routes nommées |
| [0025](./0025-prefixes-de-publication-en-constante-unique.md) | 0029 | Préfixes de publication dans une constante unique, sans `.github/` |
| [0026](./0026-brouillon-d-un-champ-a-choix-porte-toute-sa-liste.md) | — | Le brouillon d'un champ à choix porte toute sa liste ; la publication la dépose telle quelle |
| [0027](./0027-pose-d-un-formulaire-par-un-emplacement.md) | — | La pose d'un formulaire sur une page — un emplacement de nature « formulaire » qui le désigne |
| [0028](./0028-anti-abus-compteur-de-frequence-en-d1-sans-turnstile.md) | 0012 | Anti-abus — compteur de fréquence en D1, à empreintes de fenêtre, sans Turnstile — **amendé** : Turnstile retiré, D1 au lieu d'un Durable Object ; retire `I7` |
| [0029](./0029-svelte-pour-l-administration-formulaire-public-sans-framework.md) | 0011 | Îlots Svelte 5 pour l'administration ; le formulaire public, un document complet amélioré par un module du site — **amendé** : le site public n'a pas d'îlot ; crée `I16` |
| [0030](./0030-retrait-d-une-demande-temoin-tenu-par-la-base.md) | — | Le retrait d'une demande — un témoin réduit à son formulaire et à sa suite, tenu par la base ; aucun effacement d'office ; crée `I17` |
| [0031](./0031-pipeline-d-images-variantes-au-build.md) | 0019 (1.x) | Pipeline d'images — les variantes WebP de 360, 720 et 1 080 px sont produites au build ; l'original n'est plus cité par le site public — **amendé** : remplace `image.layout`/`breakpoints` par une intégration `sharp` |
| [0032](./0032-moyen-de-reprise-code-128-bits-hache.md) | 0016 (1.x) | Moyen de reprise — un code de 128 bits haché en D1, à usage unique et réémis à l'emploi — **amendé** : créé depuis l'administration par l'éditrice à la livraison ; création, remplacement et emploi ferment les autres sessions |
| [0033](./0033-remplacement-de-l-adresse-autorisee-par-l-api-des-adresses-de-destination.md) | — | Remplacement de l'adresse autorisée — l'API des adresses de destination de Cloudflare, une clé limitée aux adresses, une liaison d'envoi sans adresse fixe, une double preuve ; lève une conséquence de [0002](./0002-acheminement-email-routing-send-email.md) ; crée `I18` |
| [0034](./0034-valeurs-d-instance-domaine-derive-base-rattachee-par-son-nom.md) | — | Valeurs d'instance — quatre champs dans `instance.json`, le domaine servi en est dérivé, la base se rattache par son nom ; reprend le candidat `valeurs-d-instance-dans-le-fichier-d-instance` (0028 (1.x)), remplace les candidats 0030 (1.x) et 0032 (1.x) ; promeut `I8`, retire `I10`, crée `I19` — **sa conséquence « l'outillage de recette pose ses valeurs par-dessus » est levée par [0036](./0036-la-recette-deploie-la-configuration-derivee-telle-quelle.md)** |
| [0035](./0035-cible-de-deploiement-worker-unique-dans-le-compte-du-client.md) | 0001 (1.x) | Cible de déploiement et livraison — un Worker unique bâti par Workers Builds dans le compte du client — **amendé** : la construction met la base à niveau et n'emploie aucune clé du dépôt ; tout objet attaché à une identité naît dans une session du client |
| [0036](./0036-la-recette-deploie-la-configuration-derivee-telle-quelle.md) | — | La recette déploie la configuration dérivée telle quelle — serveur principal aux noms du produit (`colibri-cms`, `colibri`), second Worker pour les aperçus ; complète 0034 ; aucun invariant (règle de configuration) |
| [0037](./0037-les-mises-a-niveau-de-la-base-ne-font-qu-ajouter.md) | — | Les mises à niveau de la base ne font qu'ajouter — ni retrait, ni renommage, ni effacement après `0017` ; chaque version relit ce que la précédente a écrit ; complète 0035 ; crée `I20` |

`ADR-0008` n'a pas d'antécédent 1.x : il a été déposé en candidat le 2026-08-19 par le plan de
la feature `002-connexion-par-code`, et promu directement. `ADR-0009` non plus : décision neuve,
introduite en session de cadrage le 2026-09-01 (base de composants des îlots
d'administration). `ADR-0013` non plus : décision neuve, née le 2026-09-10 d'une session
qualité — la couverture par source s'est révélée hors d'atteinte derrière l'oracle d'ADR-0003.
`ADR-0014` non plus : décision neuve, née le 2026-09-11 de la montée de l'outillage Cloudflare —
Cloudflare a renommé le paquet de l'intégration de test et redémarré sa numérotation, ce qui a
rendu fausse l'identification portée par `ADR-0003`.
`ADR-0015` non plus : décision neuve, née le 2026-09-25 du chantier de mise en page de
l'administration — le canvas Colibri, entré dans le dépôt, attendait qu'on tranche son adoption.
`ADR-0016` non plus : décision neuve, née le même jour — le chargement des polices, qu'ADR-0015
avait laissé de côté parce qu'il touche la politique de sécurité.
`ADR-0017` non plus : décision neuve, née le 2026-10-03 du change `008-reglages-transverses` —
le réglage, deuxième objet publiable, attendait un lieu de déclaration ; il étend ADR-0012.
`ADR-0018` non plus : décision neuve, née le 2026-10-10 du change `010-reglage-des-formulaires` —
le formulaire, troisième objet publiable, attendait le sien ; il étend ADR-0012 et ADR-0017, un
fichier par formulaire.

`ADR-0019` à `ADR-0025` sont promus du cycle 1.x le 2026-10-11, pour le change
`011-apercu-et-publication`, le premier à publier — dans l'ordre croissant de leurs numéros 1.x,
comme le premier lot. Quatre ne sont pas repris tels quels : 0020, 0021 et 0023 sont **amendés**
à la promotion, 0022 est **complété** ; chacun le dit dans une section dédiée et marque chaque
point retouché. Deux coïncidences à ne pas lire de travers : l'ADR-0017 du cycle 1.x est ici
0023, et l'ADR-0023 du cycle 1.x est ici 0024.
`ADR-0026` n'a pas d'antécédent 1.x : déposé en candidat le 2026-10-10 par la review du change
`010-reglage-des-formulaires`, il a été tranché et promu par le change 011.
`ADR-0027` non plus : décision neuve, née le 2026-10-15 de l'arbitrage humain du change
`012-envoi-des-demandes-de-devis` — le formulaire, déclaré par ADR-0018, attendait un moyen d'être
posé sur une page ; il étend ADR-0012 et ADR-0018.
`ADR-0028` est promu du cycle 1.x le 2026-10-15, pour le change `012-envoi-des-demandes-de-devis`, le
premier à écrire le compteur de fréquence. Il est **amendé** à la promotion — Turnstile retiré par
arbitrage humain, compteur en D1 au lieu d'un Durable Object — et le dit dans une section dédiée. Il
retire sans le promouvoir le candidat `objet-de-frequence-nomme-par-une-constante` — numéroté 0027 sous
le cycle 1.x, sans rapport avec l'ADR-0027 ci-dessus : sans objet nommé, l'invariant `I7` qu'il fondait n'a plus de porteur. Trois ADR acceptés
supposaient Turnstile — 0004, 0005, 0006 — : leur ligne ci-dessus renvoie à 0028, leur fichier ne change
pas. `ADR-0029` est promu le même jour, pour le même change, le premier à charger un script sur le site
public : **amendé** — le formulaire public n'est pas un îlot Svelte, mais un document complet amélioré par
un module sans framework —, il crée l'invariant `I16`.
`ADR-0030` n'a pas d'antécédent 1.x : décision neuve, née le 2026-10-17 de l'arbitrage humain du change
`013-reception-et-suivi-des-demandes`, le premier à garder une demande en base — ce qu'une demande
retirée garde, tenu par la base, et l'absence de tout effacement d'office ; il complète ADR-0019 et crée
l'invariant `I17`.
`ADR-0032` est promu du cycle 1.x le 2026-11-08, pour le change `016-moyen-de-reprise`, avant ses
tickets. Il est **amendé** à la promotion, par arbitrage humain : le code naît dans l'administration,
créé par l'éditrice à la livraison, et son emploi ferme les autres sessions ; la mention de Turnstile
cède la place au seuil d'ADR-0028. Il ne crée aucun invariant.
`ADR-0033` n'a pas d'antécédent 1.x : décision neuve, née le 2026-11-09 de l'arbitrage humain du change
`017-remplacement-adresse-autorisee`, avant ses tickets. Il donne un porteur à `FR-013` et `FR-014`, que le
cycle 1.x avait laissés sans porteur, et lève la conséquence de l'ADR-0002 qui l'interdisait ; le fichier
de l'ADR-0002 ne change pas, la ligne de la table ci-dessus y renvoie.
`ADR-0034` et `ADR-0035` sont posés le 2026-11-18 pour le change `020-deploiement-instance-client`, avant
ses tickets, après trois constats joués sur le serveur de recette. `ADR-0034` est une décision née en 2.x :
il reprend le candidat sur les valeurs d'instance dans une forme étendue à quatre champs, et remplace les
deux candidats sur la lecture du fichier d'instance par les configurations ; l'ADR-0005 ne change pas.
`ADR-0035` promeut le candidat sur la cible de déploiement, **amendé** à la promotion : la mise à niveau de
la base par la construction, l'absence de clé de lecture, et la règle des identités de la livraison.
`ADR-0036` n'a pas d'antécédent 1.x : décision neuve, née le 2026-11-21 de l'arbitrage humain rendu à la
review du ticket 02 du change `020-deploiement-instance-client`. Il lève la conséquence de l'ADR-0034 qui
faisait poser ses valeurs « par-dessus » par l'outillage de recette ; le fichier de l'ADR-0034 ne change
pas, la ligne de la table ci-dessus y renvoie.
`ADR-0037` n'a pas d'antécédent 1.x : décision neuve, née le 2026-12-14 pendant le change
`023-nouvelle-version-sur-instance-existante`. Il écrit la règle que l'ADR-0035 renvoyait à la story
« Déployer une nouvelle version » ; le fichier de l'ADR-0035 ne change pas.

## Comment se lit un remplacement

Un ADR remplacé **reste sur disque et ne se modifie pas** — c'est la propriété qui fait sa valeur.
La redirection vit **ici**, dans la table : la colonne « Décision » du remplacé porte son
successeur, et celle du successeur porte son prédécesseur. `ADR-0003` → `ADR-0014` est le premier
remplacement du dépôt, et fixe cette forme.

Conséquence de lecture : un ADR remplacé peut encore être **cité** par un autre ADR — `ADR-0013`
cite `ADR-0003` pour son oracle, et ce renvoi reste juste, l'oracle étant précisément ce que le
remplacement conserve. Un renvoi vers un ADR remplacé n'est donc pas un renvoi mort ; il se lit
avec la table sous les yeux.

## Ce qui n'est pas encore promu

**10 décisions du cycle 1.x attendent encore** dans
[`docs/adr/_candidates/`](./_candidates/). Elles restent des candidats : `CLAUDE.md` dit « ne
pas contredire un ADR accepté », et un candidat n'en est pas un. Un renvoi vers un numéro 1.x
absent de la table ci-dessus pointe donc vers une décision **non promue** — la lire dans
l'archive, ne pas la traiter comme figée.

La promotion est un geste humain : on copie le candidat dans `docs/adr/` sous le prochain numéro
libre, on renseigne statut et date, et on retire le fichier de `_candidates/`.
