# ADR-0037 : Les mises à niveau de la base ne font qu'ajouter — ni retrait, ni renommage, ni effacement ; chaque version relit ce que la précédente a écrit
Statut : Accepté | Date : 2026-12-14

Décision née en 2.x, sans antécédent 1.x, pendant le change `023-nouvelle-version-sur-instance-existante`
(`design.md` § D6). Elle **complète** l'[ADR-0035](./0035-cible-de-deploiement-worker-unique-dans-le-compte-du-client.md),
qui renvoyait cette règle à la story « Déployer une nouvelle version » ; le fichier de l'ADR-0035 ne
change pas. Les numéros cités sont des numéros 2.x.

## Contexte

`FR-105` fait déployer une nouvelle version sur une instance existante, `FR-106` interdit que ce
déploiement entraîne une perte du contenu publié ou des brouillons, et `SC-008` en fait un critère
mesuré. Jusqu'ici, aucune instance n'avait reçu une seconde version : la question ne se posait pas.
Une instance témoin est en service depuis le 2026-12-08, livrée depuis `v0.1.1`.

L'ADR-0035 fixe la commande de mise en ligne : elle met la base à niveau, **puis** déploie, dans le
compte du client, à chaque changement de la branche principale. Il en tire une conséquence qu'il laisse
ouverte : « Entre la mise à niveau et le déploiement, la version en ligne tourne sur une base déjà mise
à niveau, et une mise à niveau interrompue laisse la base à un niveau intermédiaire. Chaque mise à
niveau future doit rester lisible par la version précédente. La règle est à écrire. »

Trois situations sont donc à tenir, et aucun poste de l'intégrateur n'atteint la base pour les réparer :

- **la fenêtre** : pendant quelques dizaines de secondes, l'ancienne version lit et écrit sur la base
  de la nouvelle ;
- **l'échec** : si une mise à niveau échoue, rien n'est déployé, et l'ancienne version reste en ligne
  sur une base à mi-chemin, pour une durée que personne ne borne ;
- **le saut** : une instance peut passer de `v0.1.1` à une version lointaine sans passer par les
  versions intermédiaires ; toutes les mises à niveau qui les séparent s'appliquent alors d'un coup,
  sous l'ancienne version.

Faits constatés le 2026-12-13. `migrations/` porte dix-sept fichiers, de `0001` à `0017`, tous présents
à `v0.1.1`, première version livrée à un client. Un seul renomme une table (`0009_medias.sql`). Aucune
mise à niveau n'a été ajoutée depuis. La base est unique, à une poignée de tables, sur le palier gratuit.

## Décision

**Toute mise à niveau de la base postérieure à `0017` ne fait qu'ajouter.**

- Elle n'emploie ni `drop table`, ni `drop column`, ni `rename` (table ou colonne), ni `delete from`.
- Une colonne ajoutée par `add column` est facultative, ou porte une valeur par défaut : une ligne
  écrite sans elle par la version précédente est acceptée.
- Elle peut ajouter une table, un index, une colonne ; elle peut remplir une colonne neuve à partir
  des autres.

**Le code d'une version relit ce que la version précédente a écrit**, dans la base comme dans le dépôt
du client : une colonne ou une clé absente vaut sa valeur par défaut, une valeur ancienne reste admise.

Les dix-sept premières mises à niveau ne sont pas jugées : elles forment le niveau de la première
version livrée, et aucune instance n'a existé sous un niveau inférieur.

La règle est tenue par un contrôle statique sur `migrations/` et prouvée par un jeu figé par version
livrée (base garnie au niveau de cette version, relue sans perte après mise à niveau) ; l'un et l'autre
sont posés par le change 023.

## Conséquences

**Positives.**

- **La fenêtre, l'échec et le saut sont couverts par une seule propriété** : une base à un niveau
  quelconque reste lisible et inscriptible par toute version plus ancienne encore en ligne.
- **`FR-106` tient par construction** : aucune mise à niveau n'a le moyen de retirer une ligne ou une
  colonne qui porte un brouillon, un état publié, une image, une demande, l'adresse autorisée ou le
  code de secours.
- **Aucun ordre de passage n'est imposé** : l'outil de livraison n'a pas à faire passer une instance
  par chaque version.
- **La règle se vérifie sans exécuter** : elle porte sur le texte des fichiers.

**Négatives — ce à quoi le code s'engage.**

- **Une table ou une colonne devenue inutile reste dans la base.** Le coût est nul à cette échelle ;
  il se voit à la lecture du schéma. Les retirer un jour demandera un ADR qui remplace celui-ci.
- **Une contrainte `check` ne peut plus être modifiée.** SQLite ne sait pas changer la contrainte d'une
  table sans la reconstruire (nouvelle table, copie, retrait, renommage), ce que la règle interdit. Les
  listes fermées tenues par la base — `suite` et `etat` des demandes, par exemple — sont donc figées :
  ajouter une valeur passe par une colonne neuve, ou par une dérogation arbitrée par l'humain en review,
  qui dira comment la fenêtre et l'échec sont tenus pour cette mise à niveau-là.
- **Une colonne neuve ne peut pas être obligatoire sans valeur par défaut**, même quand le métier la
  voudrait toujours renseignée : c'est le code qui garantit sa présence, pas la base.
- **Le code porte les valeurs par défaut et les anciennes formes** aussi longtemps qu'une instance peut
  encore les présenter, c'est-à-dire sans limite connue.
- **La règle ne juge pas le sens d'un remplissage.** Un `update` qui écrase une colonne existante n'est
  pas détecté par le contrôle statique ; le jeu figé le rattrape si la colonne est garnie, la review
  sinon.
- **Chaque version livrée à un client ajoute un jeu figé**, qui ne se modifie plus.

## Alternatives considérées

- **Étendre, puis contracter, en deux versions** (cesser de lire en `N`, retirer en `N+1`). C'est la
  pratique courante. Elle n'est sûre que si aucune instance ne saute de version : une instance passant
  de `N-1` à `N+1` appliquerait le retrait sous une version qui lit encore la colonne. Elle obligerait
  l'outil à imposer le passage par chaque version, sur des instances dont l'intégrateur n'a plus les
  accès. Écartée.
- **Déployer d'abord, mettre à niveau ensuite.** Inverse la fenêtre sans la supprimer (la nouvelle
  version tournerait sur l'ancienne base), et défait l'ordre de l'ADR-0035, constaté sur la recette le
  2026-11-18. Écartée.
- **Une règle tenue par la seule review.** `FR-106` est une promesse faite au client ; un oubli détruit
  des données sur une base que personne ne peut restaurer à sa place. Un contrôle statique coûte un
  test. Écartée.
- **Une sauvegarde de la base avant chaque mise à niveau.** Ne répond ni à la fenêtre ni à l'échec, et
  demande un rangement dans le compte du client que le palier gratuit n'offre pas sans service de plus.
  Écartée comme parade ; rien n'empêche de l'ajouter un jour.
- **Rejouer l'ancienne version du code dans les tests**, sur la base mise à niveau. Preuve plus directe,
  mais elle demande de bâtir un second Worker depuis une étiquette dans `workerd` ; la règle donne la
  même propriété par construction. Écartée pour l'instant.

## Vérifiable ?

Oui, pour la part qui porte sur les fichiers. L'invariant `I20` de `docs/architecture.md` naît de cet
ADR : aucun fichier de `migrations/` numéroté après `0017` ne porte l'une des quatre instructions
proscrites, ni un `add column` obligatoire sans valeur par défaut. Sa trace est l'occurrence, dans le
texte du fichier. Le porteur du contrôle est posé par le change 023.

Non, pour l'engagement du code à relire les anciennes formes : il relève du comportement. Il est prouvé
par le jeu figé du change 023, pas par l'arborescence, et n'entre pas dans la table.

Le modèle d'architecture n'est pas touché : aucun élément ni aucune relation n'apparaît, ne disparaît
ou ne change. La règle porte sur un élément existant, `colibri-cms.d1`.

## Contexte agent (optionnel)

- Décision influencée/générée par l'agent : oui — instruite pendant la rédaction du change 023, à
  partir de la conséquence laissée ouverte par l'ADR-0035 et des faits relevés dans `migrations/` le
  2026-12-13 ; présentée à l'humain avec l'alternative « étendre puis contracter », retenue par lui le
  2026-12-14 en lançant l'écriture de cet ADR. La conséquence sur les contraintes `check` a été relevée
  à l'écriture.
- Proposal, design (D4, D6, D7), plan de test et revue de sécurité :
  `openspec/changes/023-nouvelle-version-sur-instance-existante/`.
