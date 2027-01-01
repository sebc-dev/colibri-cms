# Remettre le site en ligne

Cette procédure s'adresse à la personne qui doit remettre le site en ligne : l'éditrice, ou un technicien
qu'elle mandate. Elle ne demande que trois choses : une session ouverte sur le compte de la plateforme du
client, une session ouverte sur son compte du dépôt, et les outils que chaque geste nomme (git, Node et npm).
Aucun geste ne demande une personne extérieure au client.

Trois situations, de la plus légère à la plus lourde. Prendre la première qui correspond.

## Situation 1. Relancer la dernière construction

À prendre quand le site public ne répond plus alors que le dépôt est intact.

1. Ouvrir une session sur le compte de la plateforme du client, puis le Worker du site, puis l'onglet de ses
   constructions.
2. Relancer la dernière construction par « Retry build ». On l'atteint en ouvrant la ligne de la construction,
   ou par le menu à trois points de cette ligne. Il est proposé aussi quand la dernière construction a réussi.
3. Attendre qu'elle finisse, puis ouvrir une page publique du site.

Ce que cela fait perdre : rien. Le contenu publié, les images, les brouillons, la liste des demandes et
l'adresse autorisée restent en place.

## Situation 2. Remplacer la clé du dépôt, quand elle n'est plus acceptée

### À quoi on la reconnaît

- Quand l'éditrice publie, l'écran lui dit « Prévenez la personne qui s'occupe de votre site ».
- Le journal du Worker porte la ligne `[publication] dépôt non abouti` avec `nature: 'acces-refuse'`.

La clé du dépôt (`JETON_DEPOT`) est créée sans date d'expiration, mais GitHub la retire de lui-même après un
an sans usage : un site où l'on ne publie pas pendant un an perd sa clé. Une clé retirée ne revient pas ; il
faut en poser une neuve.

### Poser une clé neuve

La clé se crée dans une session du client, jamais dans celle d'un tiers : une clé créée par un membre cesse de
fonctionner quand ce membre est retiré.

1. Dans une session ouverte sur le compte du dépôt du client, créer une clé à portée fine (Settings, Developer
   settings, Fine-grained tokens) : limitée à ce seul dépôt, permission « Contents : Read and write », sans
   expiration, sous un nom qui la distingue de l'ancienne. Ne pas la copier dans un terminal ni dans un fichier.
   Le compte à ouvrir et le dépôt à choisir sont ceux des lignes « Compte du dépôt » et « Dépôt du site » de la
   fiche d'instance.
2. Dans une session ouverte sur le compte de la plateforme du client, en fenêtre privée, ouvrir le Worker du
   site (Settings, Variables and Secrets) et remplacer la valeur de `JETON_DEPOT`. Choisir le type « Secret » :
   le type « Text » laisse la valeur lisible par tout membre du compte.
3. Fermer la fenêtre privée. La clé neuve, posée dans la plateforme, n'est gardée nulle part ailleurs : perdue,
   elle se remplace en rejouant cette situation.
4. Publier une modification de l'éditrice pour constater que la publication passe.
5. Dans le compte du dépôt, sur l'écran du point 1, supprimer l'ancienne clé si elle y figure encore : elle
   reste valable tant qu'elle n'est pas supprimée.

Ce que cela fait perdre : rien. Les brouillons, les demandes, l'adresse autorisée, le contenu publié et les
images restent en place.

## Situation 3. Refaire le raccordement du dépôt et la base

À prendre quand la base ou le raccordement du dépôt à la plateforme ont disparu.

Cette situation n'a pas été rejouée par un tiers : elle est écrite d'après les gestes de la mise en service,
sans épreuve par une personne qui découvrait le site. Lire chaque geste en entier avant de commencer.

Les gestes se jouent depuis un clone du dépôt du client, après `npm ci`, dans une session du client ouverte
sur son compte de la plateforme (`npx wrangler login`).

Si le Worker `colibri-cms` existe encore sur le compte de la plateforme et que ses constructions suivent
toujours le dépôt, seule la base est à refaire : sauter les gestes 1 et 4. Le raccordement et les deux clés
sont restés en place.

1. Dans la session du client sur le compte de la plateforme, refaire le raccordement : créer le Worker en
   important le dépôt du client (Compute, Workers, importer un dépôt Git). Il s'appelle `colibri-cms`. Régler
   la commande de mise en ligne sur `npm run build`, puis `npm run mise-en-ligne` ; désactiver les aperçus de
   construction ; ne suivre que la branche `main`. L'import du dépôt lance tout de suite une construction,
   qui échoue tant que la base n'existe pas : c'est attendu, le geste 3 la relance.
2. Refaire la base : `node scripts/livraison.mjs base <dépôt>`, où `<dépôt>` est le clone du dépôt du client.
3. Relancer une construction : la base, vide, reçoit toutes ses mises à niveau. Attendre la fin de la
   construction relancée et constater qu'une page publique du site répond avant de passer au geste 4. Si le
   journal de la construction dit « already has externally managed DNS records », retirer les
   enregistrements DNS restés sur le domaine, puis relancer.
4. Reposer les deux clés. Elles ont disparu avec le Worker : les poser à nouveau dans une session du client.
   (a) `JETON_DEPOT` : refaire les points 1 à 3 de la sous-section « Poser une clé neuve » de la
   situation 2. (b) `JETON_ADRESSES_EMAIL` : dans le profil du client sur le compte de la plateforme (My
   Profile, API Tokens), créer une clé limitée à la seule permission « Email Routing Addresses : Edit » sur
   le compte du client, ni clé globale ni modèle plus large, sous un nom qui la distingue de l'ancienne, et ne
   pas la copier dans un terminal ni dans un fichier. La poser sur le Worker (Settings, Variables and
   Secrets) en fenêtre privée, type « Secret ».
   Contrôle sans valeur : `CLOUDFLARE_ACCOUNT_ID=<compte> npx wrangler secret list --name colibri-cms --format json`
   doit lister les deux noms avec le type `secret_text`. `<compte>` est la valeur `compteCloudflare` du
   fichier `instance.json`, à la racine du dépôt du client. Une liste vide veut dire que les clés ont été posées en « Text » : les
   supprimer, les recréer chez leur émetteur et les poser en « Secret ».
5. Réinscrire l'adresse autorisée : `node scripts/livraison.mjs semer <dépôt> <adresse autorisée>`. La première
   connexion se fait ensuite par cette adresse.
6. L'éditrice se connecte par l'adresse autorisée, crée un nouveau code sur l'écran « Code de secours » et le
   range où elle l'entend. Personne d'autre ne le crée, ne le voit ni ne le transmet. Publier ensuite une
   modification pour constater que la publication passe. Si le geste 4 a été joué, supprimer alors les deux
   anciennes clés, si elles figurent encore chez leur émetteur : elles restent valables tant qu'elles ne sont
   pas supprimées.

Ce que cela fait perdre : une base refaite perd les brouillons, la liste des demandes, l'adresse autorisée
(réinscrite au geste 5) et le code de secours de l'éditrice : l'ancien code n'ouvre plus rien (nouveau code
au geste 6). Le contenu publié et les images sont gardés par le dépôt : ils reviennent avec la
construction.
