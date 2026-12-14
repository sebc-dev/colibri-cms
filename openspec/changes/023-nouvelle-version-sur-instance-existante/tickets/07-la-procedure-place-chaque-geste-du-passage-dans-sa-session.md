# 07 — La procédure place chaque geste du passage dans sa session

**Bloqué par :** 04
**Vérif :** observé
**Fichiers :** `docs/livraison.md`

## Ce que ça livre

L'outil de livraison sait porter le dépôt d'un client à une nouvelle version, mais aucun document
ne dit dans quel ordre jouer les gestes, ni dans la session de qui. Or à la livraison tous les
accès de l'intégrateur ont été retirés : il faut en rouvrir un, le plus étroit possible, et le
refermer (FR-105, SC-012).

Après ce ticket, la procédure de livraison porte un chapitre « Passer à une nouvelle version ».

**Ce que ce ticket livre.** Un chapitre de la procédure de livraison qui donne, dans l'ordre :

1. *Session du client* — inviter l'intégrateur comme collaborateur du dépôt, et de rien d'autre.
   Aucun accès au compte de la plateforme : la base est mise à niveau par la mise en ligne, dans
   le compte du client. Aucune clé n'est créée, lue ni transmise.
2. *Intégrateur* — se placer, dans le clone du produit, sur la version étiquetée à poser ; cloner
   le dépôt du client à neuf ; rejouer la préparation en désignant cette version, sans fichier
   d'instance ; rejouer le contrôle d'instance avec la liste des identifiants à proscrire ;
   envoyer, sans jamais imposer l'envoi.
3. *Que faire d'un refus* — clone en retard ou envoi refusé parce que l'éditrice a publié
   entre-temps : reprendre le dépôt du client, puis rejouer la préparation. Version refusée parce
   qu'antérieure : rien à faire, le dépôt est intact. Contrôle d'instance qui refuse : corriger
   dans le produit, par une nouvelle version étiquetée.
4. *Constat* — la mise en ligne s'exécute seule dans le compte du client, comme pour une
   publication ; le site public répond ; l'éditrice retrouve ses brouillons. Si la construction
   échoue, rien n'est déployé et l'ancienne version reste en ligne : le client lit le journal dans
   sa session.
5. *Session du client* — retirer l'accès de l'intégrateur au dépôt. C'est le dernier geste.

Le chapitre dit aussi ce qui ne change pas : le fichier d'instance, le contenu du site, la branche
des images, les clés posées sur le Worker.

**État.** La procédure décrit la première mise en service en six gestes et sa règle centrale :
tout objet attaché à une identité se crée dans une session du client. L'outil garde le fichier
d'instance du dépôt, inscrit la version posée, refuse une version antérieure et un clone en retard
(tickets 01 à 04). La commande de mise en ligne met la base à niveau, puis déploie (ADR-0035).

**Preuve attendue.** Mode `observé` : un document ne se prouve pas par un test. Chaque critère est
constaté sur le texte du chapitre, par citation du passage. Chaque commande citée est jouée une
fois sur des dépôts d'essai locaux, et sa sortie est jointe, pour que le chapitre ne décrive pas
une commande qui n'existe pas. La justesse des gestes faits dans les comptes du client ne se
constate qu'à l'épreuve réelle (ticket 08), qui corrigera le chapitre au besoin.

**Décisions à respecter.** Document de l'intégrateur : les termes techniques y sont admis. Aucun
identifiant de l'intégrateur ni d'un client dans le document. La règle centrale de la procédure
n'est pas affaiblie. Les mises à niveau ne font qu'ajouter (ADR-0037) : le chapitre peut dire
qu'aucune version intermédiaire n'est à poser.

**Hors périmètre.** Un passage sans l'intégrateur, par le client ou un tiers : c'est la passation
(SC-014). Le retour à une version antérieure. Toute modification de l'outil. L'épreuve sur une
instance réelle (08).

**Références.** `design.md` (D5, D8) et `security-review.md` (menaces 1 à 3) du change, ADR-0035,
ADR-0037, ADR-0021.

## Critères

- [ ] Quand on lit le chapitre du passage à une nouvelle version, chaque geste y est attribué à la session du client ou à celle de l'intégrateur, et aucun geste ne demande à l'intégrateur un accès au compte de la plateforme   (SC-07a)
- [ ] Quand on lit le chapitre du passage à une nouvelle version, il dit de reprendre le dépôt du client puis de rejouer la préparation quand l'envoi est refusé, et il n'indique nulle part d'imposer l'envoi   (SC-07b)
- [ ] Quand on lit le chapitre du passage à une nouvelle version, son dernier geste est le retrait de l'accès de l'intégrateur au dépôt du client   (SC-07c)
