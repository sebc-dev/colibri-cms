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
  propriétaire. `--sortie` est obligatoire ; l'outil refuse un dossier inexistant ou situé dans un dépôt
  versionné (clone du client, clone du produit, autre dépôt), car le fichier porte l'adresse de
  l'intégrateur. Le garder : il marque
  chaque accès « à retirer ». Remplir à la main ses colonnes « au nom de » et « où la valeur est
  rangée ».
- *Intégrateur* : supprimer le fichier de la clé et révoquer la clé.
- Puis l'épreuve de révocation (cahier de recette, section « Livraison »), qui commence par le retrait de
  chaque accès marqué « à retirer », des adresses de destination de test, et par `wrangler logout`.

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
