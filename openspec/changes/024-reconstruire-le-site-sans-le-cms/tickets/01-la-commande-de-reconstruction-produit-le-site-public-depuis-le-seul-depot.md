# 01 — La commande de reconstruction produit le site public depuis le seul dépôt

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/reconstruire.mjs`, `package.json`, `.gitignore`, `scripts/batir-site-jetable.mjs`, `tests/static/reconstruction-statique.test.ts`

## Ce que ça livre

Le produit promet un site qui survit à la disparition de l'intégrateur. Le dépôt d'un client porte
déjà tout ce qu'il faut pour rebâtir son site : le code, le contenu publié et, sur la branche des
images, les octets des images publiées. Mais aucune commande ne produit le site public seul : la
construction ordinaire mêle les pages publiques à l'administration et à la réception des demandes.

Après ce ticket, une commande du dépôt produit le site public complet, images comprises, sous la
forme d'un dossier de fichiers à servir tels quels, sans compte, sans clé et sans connexion à la
plateforme.

**Ce que ce ticket livre :**

- La commande `npm run reconstruire` joue la récupération des images puis la construction
  ordinaire du site, telles qu'elles sont, et copie le seul dossier des pages publiques vers
  `site-reconstruit/`, à la racine du dépôt.
- Le dossier produit porte une page par page déclarée, avec ses textes publiés, ses images à leurs
  emplacements et ses formulaires de devis, tels que la construction ordinaire les rend.
- Le dossier produit ne porte ni page de l'administration, ni programme qui reçoit une demande.
- Quand la construction refuse (image posée sans octets, par exemple), la commande s'arrête avec un
  code de sortie non nul, laisse lire la cause, et ne laisse aucun dossier `site-reconstruit/`, pas
  même celui d'une passe précédente.
- `site-reconstruit/` est ignoré par git.

**État du code.** `npm run build` lance d'abord `scripts/recuperer-images-publiees.mjs`, qui
extrait la branche des images vers `./medias` sans clé, puis `astro build`. La sortie `dist/client`
porte les pages publiques en fichiers ; le reste part dans le Worker. La construction refuse déjà
une image posée sans octets et un formulaire introuvable. Le banc
(`scripts/batir-site-jetable.mjs`) bâtit déjà plusieurs sites jetables, dont un avec images et un
dont une image manque, et consigne chaque passe dans un `resultat.json` que les tests statiques
jugent.

**Décisions à respecter.**

- La reconstruction est la construction ordinaire, dont on ne garde que les pages publiques : ni
  générateur à part, ni mode de construction propre, ni rendu nouveau. Le gabarit du site, le rendu
  des emplacements et le noyau ne changent pas.
- La commande est un script du dépôt, comme `scripts/recuperer-images-publiees.mjs`. Aucune lecture
  nouvelle du fichier d'instance (I19), aucune route serveur nouvelle sur le public (FR-097).
- Les refus existants de la construction sont gardés tels quels : la commande n'en ajoute pas et
  n'en masque aucun.
- Les noms `npm run reconstruire` et `site-reconstruit/` sont fixés par ce ticket. La procédure
  déposée chez le client les citera : ils ne changent plus ensuite sans elle.
- Les tests jugent de vrais fichiers bâtis : le banc joue la commande sur un site jetable et les
  tests lisent le dossier produit (ADR-0014). Aucun faux de la plateforme. Les tests statiques
  existants restent verts sans retouche.
- À constater pendant ce ticket : la construction aboutit sur un poste qui n'est connecté à aucun
  compte de la plateforme. Si l'adaptateur de la plateforme exige un compte, le dire et s'arrêter :
  c'est une décision à part, pas une ligne de ce ticket.

**Hors périmètre.** Le texte de la procédure (02), son dépôt chez le client (03), le contrôle des
fiches d'images (04), l'épreuve sur une instance réelle et ce que lit un visiteur qui envoie un
formulaire (05). Reconstruire l'administration. Héberger le site reconstruit. Une reconstruction
hors réseau.

**Références.** `design.md` (D3, D4, D5), `test-plan.md` et `security-review.md` (menaces 3 et 4)
du change, ADR-0014, ADR-0019, ADR-0020, invariant I19.

## Critères

- [x] Quand la commande de reconstruction est lancée dans un clone du dépôt du client, sur un poste qui n'est connecté à aucun compte et ne porte aucune clé, elle aboutit et produit un dossier qui porte une page pour chaque page déclarée   (SC-01a)
- [x] Quand le site est reconstruit depuis un dépôt dont l'éditrice a publié, chaque page reconstruite porte les textes publiés de cette page   (SC-01b)
- [x] Quand le site est reconstruit depuis un dépôt dont une page publiée pose des images, chaque page reconstruite porte ces images aux mêmes emplacements, avec leur description   (SC-01c)
- [x] Quand une page publiée pose une image dont la branche des images ne porte pas les octets, la reconstruction s'arrête en nommant cette image, et ne produit aucun site   (SC-01d)
- [x] Quand le site est reconstruit puis bâti par la construction ordinaire depuis le même dépôt, chaque page publique a le même contenu dans les deux   (SC-01e)
- [x] Quand le site est reconstruit depuis un dépôt dont une page publiée pose un formulaire de devis, cette page reconstruite porte ce formulaire, avec ses choix et ses prix   (SC-01f)
- [x] Quand on examine le dossier que la reconstruction produit, il ne porte aucune page de l'administration ni aucun programme qui reçoit une demande   (SC-01g)
