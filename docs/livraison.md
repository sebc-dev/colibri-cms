# Livrer une instance

Document de l'intégrateur. Il donne l'ordre des gestes pour mettre en service une instance au nom d'un
client et, pour chacun, **dans la session de qui** il se fait. Décisions : ADR-0035 (Worker unique dans
le compte du client), ADR-0034 (valeurs d'instance), ADR-0032 (code de secours), ADR-0033 (adresses de
destination), ADR-0021 (clé du dépôt), ADR-0002 (acheminement des e-mails).

## La règle centrale

Tout objet dont le fonctionnement dépend de la personne qui l'a créé se crée dans une session **du
client**, jamais dans celle de l'intégrateur : un objet créé par un membre cesse de fonctionner quand ce
membre est retiré, et le site casse le jour où les accès d'Isometria sont révoqués (SC-012, SC-013).
Quatre objets sont dans ce cas :

| Objet | Où il vit | Créé dans la session |
|---|---|---|
| Clé du dépôt (`JETON_DEPOT`) : portée fine, ce seul dépôt, `Contents: Read and write`, sans expiration | secret du Worker | GitHub du client |
| Clé des adresses (`JETON_ADRESSES_EMAIL`) : « Email Routing Addresses Edit » | secret du Worker | Cloudflare du client |
| Clé de construction : celle que Workers Builds crée par défaut au raccordement | Workers Builds | Cloudflare du client |
| Raccordement du dépôt à Workers Builds, et application GitHub de Cloudflare | les deux comptes | GitHub et Cloudflare du client |

Tout le reste (le Worker, la base, la zone DNS, la ligne de l'adresse autorisée, le contenu du dépôt)
n'est attaché à personne : l'intégrateur, membre du compte, peut le créer. Qui tient le clavier n'est pas
l'objet de la règle : l'intégrateur peut le tenir dans une session ouverte par le client sur ses
propres comptes, **en sa présence** ; il n'emploie jamais la sienne pour ces quatre objets.

## Prérequis

- Un nom de domaine acheté par le client **hors du compte Cloudflare** : aucun moyen de paiement n'y est
  enregistré (palier gratuit).
- L'adresse e-mail du client, celle qu'il utilise sur ses comptes, et l'adresse qui sera l'adresse
  autorisée.
- La présence de l'éditrice, au geste 5.
- Un clone du produit sur le poste de l'intégrateur, `npm ci` joué, et `gh` connecté au compte GitHub de
  l'intégrateur.
- `git`, `sh` et `tar` sur ce poste : `depot` les lance. Celle qui manque est nommée, avec l'invitation à
  l'installer.
- Une **version étiquetée** du produit : `git tag` doit lister l'étiquette que `depot` recevra
  (`--version`). Sans étiquette, `depot` refuse.
- La liste des identifiants à proscrire : tout ce qui appartient à l'intégrateur. Son nom, ses domaines,
  ses adresses, le nom de son compte GitHub, l'identifiant de son compte Cloudflare.

Les gestes `base`, `semer` et `inventaire` lancent le `wrangler` installé avec le produit : lancés depuis un
clone dont les dépendances sont installées (`npm ci`), ils n'ont rien à régler sur le poste. Une commande
introuvable est nommée par le geste, qui n'écrit alors rien.

## Les gestes, dans l'ordre

### 1. Session du client — les comptes

1. Ouvrir le compte Cloudflare et le compte GitHub au nom du client, qui en est le propriétaire. Aucun
   moyen de paiement n'est demandé ; n'en saisir aucun.
2. Dans le compte GitHub du client, créer le dépôt du site : **privé**, vide, sans fichier de départ.
3. Inviter l'intégrateur. Il reste invité jusqu'à la livraison.
   - Cloudflare : membre du compte, portée « compte entier », avec **deux rôles** : « D1 Admin » et
     « Administrator Read Only ». Ils suffisent à `base`, `semer` et `inventaire`. Ne donner ni
     « Administrator » ni « Super Administrator ».
   - GitHub : collaborateur du dépôt.
4. Passer le nom de domaine au DNS Cloudflare : choisir **« Connect a domain »** (ni « Transfer », ni
   « Buy »), palier **Free**, puis remplacer les serveurs de noms chez le registraire.
5. **Supprimer les enregistrements que Cloudflare a importés pour le domaine nu** (A, AAAA, CNAME). Tant
   qu'ils existent, la première construction ne peut pas rattacher le domaine au Worker
   (« already has externally managed DNS records », code 100117) et le site répond 525.
6. Activer Email Routing sur le domaine, sans créer de règle ; accepter le retrait des enregistrements MX
   importés.
7. Ajouter l'adresse autorisée comme adresse de destination et la faire vérifier (le client clique dans
   sa boîte).
8. Relever deux valeurs pour le fichier d'instance : l'identifiant du compte Cloudflare (les 32
   caractères qui suivent `dash.cloudflare.com/` dans la barre d'adresse) et le nom du dépôt
   (`propriétaire/dépôt`).

### 2. Intégrateur

**La connexion.** Après avoir accepté l'invitation Cloudflare, rejouer `npx wrangler login` : une
connexion antérieure à l'invitation ne voit pas le compte du client (« Authentication error », code
10000). `npx wrangler whoami` doit lister le compte du client.

**Le fichier d'instance.** L'écrire **hors du clone du produit**. Il porte quatre champs, dont aucun
n'est un secret (ADR-0034) :

```json
{
  "domain": "<nom de domaine du client>",
  "senderAddress": "code@<nom de domaine du client>",
  "depotDePublication": "<propriétaire>/<dépôt>",
  "compteCloudflare": "<identifiant du compte Cloudflare du client>"
}
```

`senderAddress` est l'adresse d'où partent les codes de connexion : elle appartient au domaine du client
ou à l'un de ses sous-domaines, et n'a pas à être créée.

**Les commandes.** Depuis le clone du produit, `<dépôt>` étant un clone local, vide, du dépôt du client :

```sh
node scripts/livraison.mjs depot <dépôt> --version <étiquette> --instance <fichier>
node scripts/livraison.mjs controler <dépôt> --proscrire <identifiant1>,<identifiant2>,…
node scripts/livraison.mjs base <dépôt>
git -C <dépôt> push -u origin HEAD:main
git -C <dépôt> push origin media
```

`--proscrire` reçoit la liste des identifiants à proscrire (voir les prérequis). Le contrôle refuse le
dépôt s'il en trouve un dans un fichier versionné, ou s'il y trouve un secret. `depot` dépose le fichier
d'instance (`instance.json`) dans le clone ; `base` crée la base dans le compte que ce fichier désigne.
`controler` lit aussi l'historique (toutes les branches : auteur, personne qui a posé l'enregistrement, message) ; à lancer sur un clone à jour.
Il lit aussi chaque ancienne version de chaque fichier, sur toutes les branches (images comprises) : un identifiant
désigné ou une valeur de la forme d'une clé d'accès enregistré puis retiré fait refuser le dépôt (« ancienne version »),
avec ou sans `--proscrire` pour les clés ; le refus nomme le fichier, jamais la valeur. Avant le premier envoi, rejouer
la préparation sur un clone neuf. Après un envoi, révoquer la clé chez l'émetteur et en créer une autre : le dépôt reste
refusé, c'est le signal voulu.

Chaque commande doit finir sans refus avant de passer à la suivante. Un refus de `controler` interdit de
pousser : on corrige chaque ligne signalée (`champ : motif`), puis on rejoue `controler` jusqu'à ce qu'il
ne refuse plus. Une ligne signalée dans un fichier du produit se corrige dans le produit, par une
nouvelle version étiquetée, puis `depot` est rejoué sur un clone neuf. Les deux `push` ne partent qu'une
fois le contrôle passé sans refus.

### 3. Session du client — les clés et le raccordement

Les points 1 à 3 créent, **dans la session du client** et jamais dans celle de l'intégrateur, les quatre
objets du tableau de la règle centrale : clé du dépôt, clé des adresses, clé de construction (née du
raccordement) et raccordement avec l'application GitHub de Cloudflare. Le point 4 règle le raccordement :

1. **Clé du dépôt** : dans le compte GitHub du client (Settings → Developer settings → Fine-grained
   tokens), une clé à portée fine, limitée à ce seul dépôt, `Contents: Read and write`, sans expiration.
   Ne pas la copier dans un terminal ni dans un fichier.
2. **Clé des adresses** : dans le profil Cloudflare du client (My Profile → API Tokens), une clé
   « Email Routing Addresses : Edit » sur son compte. C'est une clé d'utilisateur du client, la forme
   éprouvée. La même permission existe pour une clé du compte (Manage account → Account API tokens) ;
   cette forme n'a pas été éprouvée.
3. **Application et raccordement** : créer le Worker en important le dépôt du client (Compute → Workers →
   importer un dépôt Git). Cela installe l'application GitHub de Cloudflare sur ce seul dépôt et le
   raccorde à Workers Builds. Le Worker s'appelle **`colibri-cms`**. Le raccordement crée la **clé de
   construction**, par défaut, dans le profil du client ; elle porte « D1 : Edit », ce qui suffit à
   mettre la base à niveau.
4. **Réglage du raccordement — commande de mise en ligne** : `npm run build`, puis `npm run mise-en-ligne` ; aperçus de
   construction désactivés ; branche `main` seule (la branche `media` ne déclenche rien).

### 4. Première construction, puis les secrets

L'intégrateur constate la première construction : la base, vide, reçoit toutes ses mises à niveau, et une
page publique du domaine du client répond. Si le journal de la construction dit « already has externally
managed DNS records », revenir au point 5 du geste 1, puis relancer la construction.

Ensuite, **session du client** : poser `JETON_DEPOT` et `JETON_ADRESSES_EMAIL` sur le Worker (Settings →
Variables and Secrets), en fenêtre privée, fermée à la fin. **Choisir le type « Secret »** pour les deux :
l'écran propose « Text » par défaut, qui laisse la valeur lisible par tout membre du compte. **Aucune
valeur de clé ne passe par un terminal.**

L'intégrateur vérifie les noms et le type, jamais les valeurs :

```sh
CLOUDFLARE_ACCOUNT_ID=<compte du client> npx wrangler secret list --name colibri-cms --format json
```

La sortie doit lister les deux noms avec le type `secret_text`. Une liste vide veut dire que les clés ont
été posées en « Text » : le client les supprime, les recrée chez leur émetteur, puis les pose en
« Secret ».

### 5. Première connexion

- *Intégrateur* : `node scripts/livraison.mjs semer <dépôt> <adresse autorisée>`.
- *Éditrice* : première connexion par l'adresse autorisée, puis création du code de secours sur l'écran
  « Code de secours », qu'elle note. Ni l'intégrateur ni l'outil ne créent, ne voient, ne transmettent
  ce code (ADR-0032).

### 6. Inventaire, puis épreuve

- *Intégrateur* : créer, dans **son propre** profil Cloudflare (My Profile → API Tokens), une clé limitée
  au compte du client, avec deux permissions en lecture : « Account Settings » et « Workers Scripts ». Date de début au jour même, fin au lendemain.
  `inventaire` la lit dans la variable `CLOUDFLARE_API_TOKEN` et ne l'emploie que pour la lecture des membres
  du compte et de l'horaire du déclencheur hebdomadaire ; la clé n'est confiée à aucune commande que l'outil lance (`wrangler`, `gh`, `git`) : `wrangler` emploie sa connexion. Il en va de même pour `base` et `semer`, clé présente ou non sur le poste. La déposer dans un
  fichier lisible de lui seul, sans la faire passer par l'historique de commandes.
- *Intégrateur* : `node scripts/livraison.mjs inventaire <dépôt> <adresse du client> --sortie <dossier>`, **avant** tout
  retrait. L'adresse est celle du client sur son compte Cloudflare : l'outil le reconnaît ainsi parmi les
  membres. L'outil écrit `inventaire-<date>.md` dans le `<dossier>` désigné, lisible de son seul
  propriétaire. `--sortie` est obligatoire ; l'outil refuse un dossier inexistant, interdit en écriture,
  ou situé dans un dépôt versionné (clone du client, clone du produit, autre dépôt, même abîmé ou disparu tant que sa marque
  « .git » ou « HEAD » est là), car le fichier porte l'adresse de l'intégrateur. Le garder : il marque
  chaque accès « à retirer ». Remplir à la main ses colonnes « au nom de » et « où la valeur est
  rangée ».
  L'outil ne remplace jamais un inventaire : si l'emplacement porte déjà une entrée au nom du fichier du jour,
  il s'arrête avant toute lecture de la plateforme. La renommer ou la retirer, puis relancer ; aucune option
  ne force le remplacement.
- *Intégrateur* : supprimer le fichier de la clé et révoquer la clé.
- Puis l'épreuve de révocation (cahier de recette, section « Livraison »), qui commence par le retrait de
  chaque accès marqué « à retirer », des adresses de destination de test, et par `wrangler logout`.

- *Intégrateur* : remplir avec le client la fiche d'instance du modèle `docs/dossier-d-instance/` : adresse du
  site et adresse de l'administration, dépôt du site, comptes, leur fournisseur, leur nom et le nom au titre
  duquel ils sont ouverts, comptes qui dépendent de la boîte de l'adresse autorisée. Aucune valeur de clé, de mot
  de passe ni de code n'y figure.
- *Intégrateur* : remettre le dossier au client, qui le garde dans un espace à lui qu'il choisit lui-même ; cet
  espace n'est pas plus ouvert que les comptes que le dossier décrit, donc ni un dépôt (pas même celui du
  client, lisible de tout collaborateur), ni un partage public.
- *Intégrateur* : retirer le dossier rempli de tout espace de l'intégrateur (poste, messagerie, stockage).
  C'est le dernier geste de la livraison.

## Passer à une nouvelle version

Le site est livré, tous les accès de l'intégrateur sont retirés, et le produit a une nouvelle version
étiquetée à poser sur l'instance du client. Il faut rouvrir un accès, le plus étroit possible, et le
refermer (FR-105, SC-012). Décisions : ADR-0035 (la mise en ligne migre la base, puis déploie), ADR-0037
(les mises à niveau ne font qu'ajouter), ADR-0021 (clé du dépôt).

**La règle centrale ne bouge pas.** Le passage ne crée aucun objet attaché à une identité : aucune clé
n'est créée, lue ni transmise, et l'intégrateur n'a **aucun accès au compte de la plateforme**. La base
est mise à niveau par la mise en ligne, qui s'exécute dans le compte du client. Aucune version
intermédiaire n'est à poser : on pose directement la version voulue, même si plusieurs ont été publiées
depuis la dernière.

**La procédure de reconstruction.** La préparation dépose `RECONSTRUIRE.md` à la racine du dépôt, lu dans
la version désignée et posé au même moment que `VERSION` : un client déjà livré le reçoit, ou le voit
remplacé, au prochain passage de version. Le fichier est le même octet pour octet chez tous les clients ;
si la version désignée ne le porte pas, aucun fichier n'est posé et celui que le dépôt portait est retiré.

**Ce qui ne change pas** : le fichier d'instance (`instance.json`, celui que le dépôt porte déjà), le
contenu du site, la branche des images (`media`) et les clés posées sur le Worker.

### P1. Session du client — l'accès

Dans le compte GitHub du client, inviter l'intégrateur comme **collaborateur du dépôt**, et de rien
d'autre : ni membre du compte Cloudflare, ni clé, ni accès à un autre dépôt.

### P2. Intégrateur — la préparation et l'envoi

Dans le clone du produit, `<dépôt>` étant un **clone neuf** du dépôt du client (pas un clone ancien) :

```sh
git checkout <étiquette>
git clone <dépôt du client> <dépôt>
node scripts/livraison.mjs depot <dépôt> --version <étiquette>
node scripts/livraison.mjs controler <dépôt> --proscrire <identifiant1>,<identifiant2>,…
git -C <dépôt> push -u origin HEAD:main
```

- `<étiquette>` est la version à poser. Le clone du produit est placé dessus avant `depot`.
- `depot` est joué **sans `--instance`** : il garde le fichier d'instance que le dépôt porte déjà. Il
  ne pousse rien.
- `controler` est rejoué avec la liste des identifiants à proscrire (voir les prérequis) : la nouvelle
  version ne doit introduire aucun identifiant de l'intégrateur.
- Sur un dépôt préparé avant que la préparation n'inscrive la version, `depot` aboutit et dit que la
  version en place n'était pas connue : c'est attendu tant que le dépôt du client n'a pas reçu une
  version qui inscrit son nom, y compris aux reprises du point P3.
- L'envoi n'est fait qu'une fois `controler` passé sans refus, et il n'est **jamais imposé** : s'il est
  refusé, on ne le contourne pas, on suit le point P3. La publication de l'éditrice n'est jamais
  écrasée.

### P3. Intégrateur — que faire d'un refus

- **Clone en retard sur le dépôt du client**, ou **envoi refusé** parce que l'éditrice a publié entre
  `depot` et l'envoi : reprendre le dépôt du client, puis rejouer la préparation.

  ```sh
  git -C <dépôt> fetch origin
  git -C <dépôt> reset --hard origin/main
  node scripts/livraison.mjs depot <dépôt> --version <étiquette>
  ```

  Le clone de travail ne porte rien d'autre que ce que `depot` y a posé : le reprendre ne perd rien.
  Rejouer ensuite `controler`, puis l'envoi.
  Un clone seulement **en avance** (il porte tout ce que le dépôt du client a reçu, plus des
  enregistrements non envoyés) est accepté : `depot` se poursuit, il n'y a rien à reprendre.
- **`depot` s'arrête pendant qu'il écrit** (copie ou enregistrement des fichiers préparés en échec) :
  il remet le dépôt dans son état d'avant (mêmes fichiers suivis, même dernier enregistrement, rien en
  attente ; un dépôt vide redevient vide) et le dit. Corriger la cause nommée, puis rejouer la même
  commande. Les fichiers que git ignore dans le clone ne sont pas rendus.
  Si la remise en état échoue elle aussi, le message dit que le dépôt est **resté modifié**, donne
  entre parenthèses la raison de cet échec quand git ou le disque l'a dite (un index verrouillé, un
  droit refusé), puis la commande qui remet le dépôt. Lever d'abord cette raison, jouer la commande,
  puis rejouer `depot`.
- **`depot` s'arrête sur la branche des images** (création, copie des images, ajout ou enregistrement
  en échec), ce qui n'arrive que si le dépôt n'a pas encore cette branche, donc surtout à la première
  livraison : l'enregistrement principal est fait et n'est pas défait, et le message le dit. Ne rien
  envoyer. `depot` retire ce que l'amorce a commencé, puis vérifie ce qui en reste.
  Si rien ne reste, corriger la cause nommée, puis rejouer la même commande, qui amorce la branche des
  images sans toucher à l'enregistrement principal.
  Si la branche des images ou son arbre de travail temporaire est resté (ou si cela n'a pas pu être
  vérifié), le message le dit, avec la raison, et finit par la commande qui le retire : la lancer
  **avant** de rejouer `depot`. Sans elle, le rejeu peut tenir une branche restée pour déjà posée.
- **Version antérieure à celle que le dépôt porte** : `depot` la refuse et le dépôt est intact. Rien à
  faire : choisir une version qui suit celle du dépôt, ou ne pas passer, et aller directement à P5.
- **`controler` dit que la commande « git » est introuvable** : le dépôt n'a pas été contrôlé et rien
  n'a été écrit. Installer git sur le poste, puis rejouer la même commande ; on ne pousse pas avant.
- **`controler` dit que le chemin n'existe pas, n'est pas un dépôt versionné ou n'est pas la copie de
  travail d'un dépôt** : rien n'a été contrôlé ni écrit. Rejouer la commande en désignant le clone du
  dépôt du client. S'il dit que le chemin n'a pas pu être lu comme un dépôt versionné, lever d'abord la
  raison donnée entre parenthèses.
- **`controler`, `base`, `semer` ou `inventaire` dit que le fichier « instance.json » n'a pas pu être lu** :
  rien n'a été contrôlé ni écrit. Fichier introuvable : désigner la racine du clone, ou jouer d'abord
  `depot` si le dépôt du client est encore vide. Sinon, lever la raison donnée entre parenthèses, puis
  rejouer la même commande.
- **`inventaire` dit que l'emplacement ne peut pas recevoir le fichier** : l'inventaire n'a pas été écrit,
  et aucun fichier partiel n'est laissé. Lever la raison donnée entre parenthèses ou désigner un autre
  dossier, puis rejouer la même commande.
- **`inventaire` dit que le fichier du jour n'est pas remplacé** : l'inventaire n'a pas été écrit et ce que
  porte l'emplacement est intact. Renommer ou retirer ce qui porte ce nom (il peut avoir été complété à la
  main), puis rejouer la même commande.
- **`depot` dit que le disque a refusé un accès pendant la préparation** : le dépôt est intact. Lever la
  raison donnée entre parenthèses ; si elle vise le dossier temporaire du poste, en désigner un autre par
  la variable `TMPDIR`. Puis rejouer la même commande.
- **`controler` refuse** : on ne pousse pas. Une ligne signalée dans un fichier du produit se corrige
  dans le produit, par une nouvelle version étiquetée ; `depot` est rejoué sur un clone neuf avec cette
  version.
- **`controler` refuse pour ce que le dépôt portait déjà** : un dépôt livré avant l'identité neutre
  garde, dans son historique, un enregistrement au nom de l'intégrateur. Aucune version ne l'efface, et
  l'historique du client ne se réécrit pas. On joue alors `controler`, avec la même liste, sur un second
  clone neuf du dépôt du client où `depot` n'est pas joué (le témoin), et on compare ses refus à ceux
  du dépôt préparé. Les refus sont écrits sur la sortie d'erreur : c'est elle qu'on capture.

  ```sh
  git clone <dépôt du client> <témoin>
  node scripts/livraison.mjs controler <témoin> --proscrire <identifiant1>,<identifiant2>,… 2> <refus du témoin>
  node scripts/livraison.mjs controler <dépôt> --proscrire <identifiant1>,<identifiant2>,… 2> <refus du dépôt préparé>
  sort <refus du témoin> > <témoin trié> ; sort <refus du dépôt préparé> > <dépôt préparé trié>
  diff <témoin trié> <dépôt préparé trié>
  ```

  La comparaison ne vaut que si les deux fichiers de refus ne sont pas vides. Une ligne du dépôt préparé
  est admise dans deux cas seulement : elle figure telle quelle dans les refus du témoin ; ou elle est la
  forme « `<fichier>` : ancienne version — … » d'une ligne « `<fichier>` : … » du témoin, ce qui arrive
  quand la nouvelle version a corrigé ou retiré ce fichier, dont l'ancien contenu reste dans l'historique.
  Toute autre ligne du dépôt préparé interdit l'envoi et se traite par le point précédent.

  Si toutes les lignes sont admises, la nouvelle version n'introduit ni fichier ni enregistrement qui
  porte un identifiant : on rejoue `controler` sur le dépôt préparé avec les seuls identifiants qu'aucune
  ligne du témoin ne signale, et l'envoi part s'il ne refuse plus. S'il n'en reste aucun, `controler` se
  rejoue sans `--proscrire` : `--proscrire` sans valeur est une erreur d'usage. Les deux fichiers de
  refus sont gardés avec les sorties du passage.

### P4. Constat

La mise en ligne s'exécute seule, dans le compte du client, comme pour une publication. L'intégrateur
constate que la page publique du domaine du client répond, et que l'éditrice retrouve ses brouillons.
L'issue de la construction se lit depuis le dépôt, sans accès à la plateforme : l'application GitHub de
Cloudflare inscrit sur l'enregistrement envoyé un contrôle « Workers Builds: colibri-cms », que tout
collaborateur lit (page de l'enregistrement, ou `gh api repos/<propriétaire>/<dépôt>/commits/<enregistrement>/check-runs`).
Si la construction échoue, rien n'est déployé et l'ancienne version reste en ligne : le client lit le
journal de construction dans **sa** session et le communique ; l'intégrateur n'ouvre aucun accès au
compte de la plateforme pour le lire.

### P5. Session du client — le retrait

Retirer l'accès de l'intégrateur au dépôt du client. **C'est le dernier geste** du passage : tant qu'il
n'est pas fait, l'intégrateur est encore collaborateur.
Il se fait aussi quand le passage s'arrête avant l'envoi (version refusée, `controler` refusé, choix de ne
pas passer) : l'accès se retire même sans envoi.

## À signaler

- L'adresse autorisée entre dans l'historique de commandes du poste qui joue `semer` ; l'adresse du
  client sur son compte Cloudflare, dans celui du poste qui joue `inventaire`. Purger ces historiques.
- Les captures de l'épreuve ne montrent jamais un écran de création de clé.
- Les commits que `depot` pose dans le dépôt du client portent toujours l'identité neutre de la livraison
  (Livraison ColibriCMS, `livraison@colibri.invalid`), quelle que soit l'identité git du poste ou du clone.
- La clé de construction est large et sans expiration : elle ouvre en écriture Workers, D1 et d'autres
  services du compte du client. Elle vit dans le profil du client.
- Un changement d'horaire du déclencheur hebdomadaire met jusqu'à un quart d'heure à prendre effet ; la
  publication suivante rétablit l'horaire du dépôt.
