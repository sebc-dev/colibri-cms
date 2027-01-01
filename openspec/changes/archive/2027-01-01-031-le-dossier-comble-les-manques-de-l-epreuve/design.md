## Context

Motivation : voir `proposal.md` - Why. Le dossier est du texte (`docs/dossier-d-instance/`), gardé par
des tests qui le lisent et par la spec `dossier-d-instance`. Trois contraintes pèsent sur l'écriture :

- la fiche ne porte ni introduction, ni consigne de livraison ou de garde, et aucune ligne à remplir ne
  parle de clé, de code, de mot de passe ou de rangement ;
- les étapes numérotées de « Publier » sont celles de l'écran « Aide », à l'identique, et cette partie
  n'emploie aucun terme de développeur (FR-117) ;
- le bloc de commandes du réétablissement est joué tel quel par un test sur la base locale.

## Goals / Non-Goals

**Goals :**
- Chaque manque de l'issue #514 comblé là où le lecteur le rencontre, en peu de mots.
- Un test par manque, et un accord tenu entre le texte et les constantes du produit qu'il cite.

**Non-Goals :**
- Reprendre les autres questions des lectures à froid.
- Modifier le produit, l'écran « Aide » ou le bloc de commandes.

## Decisions

**D1 — La table des comptes gagne trois colonnes.** « Fournisseur » et « Nom du compte » distinguent
deux comptes ouverts au même titulaire ; « Où le lire » dit avec quoi remplir la ligne. Cloudflare et
GitHub y sont déjà écrits : le produit n'en admet pas d'autre, et le dossier nomme déjà GitHub. L'aide
reste à côté de la ligne qu'elle éclaire : la fiche n'a toujours pas d'introduction. Écarté : un mode
d'emploi en tête de fiche, que l'humain a fait retirer le 2026-12-28 (change 025, ticket 08).

**D2 — L'exigence de la fiche est modifiée, sans lever son interdit.** La spec permettait de dire, à
côté d'une ligne, ce qu'elle attend ; elle l'exige désormais pour chaque compte, avec l'endroit où le
lire. Elle exige aussi de dire quoi faire d'un « oui » : ce n'est ni une consigne de livraison ni une
consigne de garde, et cela s'adresse au client qui relit sa fiche.

**D3 — Le nom du compte, pour la boîte, est l'adresse e-mail elle-même.** C'est la seule chose qui
distingue deux boîtes d'un même titulaire. Une adresse n'est ni une clé, ni un mot de passe, ni un code
(FR-112) : elle n'ouvre rien sans la boîte. La fiche remplie ne va toujours dans aucun dépôt.

**D4 — Le dépôt se nomme dans « Le site ».** Une ligne « Dépôt du site », sous la forme que montre son
adresse. La situation 2 y renvoie, dans une phrase qui ne parle pas de clé : aucune procédure ne lie la
fiche à une clé (change 025, ticket 07).

**D5 — L'ancienne clé se supprime après une publication réussie.** Avant, rien ne prouve que la neuve
est acceptée. La clé neuve reçoit donc un nom qui la distingue.

**D6 — La connexion est décrite dans « Publier ».** C'est la partie de l'éditrice, et publier commence
par entrer. Le réétablissement y renvoie. Le texte est en paragraphe et en puces : les seules étapes
numérotées de cette partie restent celles de l'écran « Aide ». Écarté : une septième partie, qui
changerait la structure du modèle pour quelques lignes.

**D7 — Le lien de vérification : le constat, pas la cause.** L'épreuve a montré une adresse marquée
vérifiée sans qu'aucun lien n'arrive. Le texte fait regarder la marque d'abord, et dit qu'aucun lien
n'est alors à attendre.

**D8 — « Si le code n'arrive pas » suit l'ordre du moins coûteux au plus coûteux** : adresse saisie,
boîte et indésirables, adresse de destination, journal des e-mails, liaison d'envoi, journal du Worker.
La minute d'attente après une vérification vient de l'ADR-0033 et du change 018.

**D9 — Le retour se distingue d'un simple changement d'adresse.** Tant que l'éditrice entre, l'écran
« Adresse e-mail » suffit (ADR-0033) ; la procédure ne sert au retour que si elle n'entre plus.

**Conformité.** ADR-0001 (réponse identique quelle que soit l'adresse), ADR-0021 (clé du dépôt),
ADR-0032 (le code de secours n'est jamais lu), ADR-0033 (adresses de destination vérifiées). Aucun n'est
contredit ; aucune décision structurante neuve, donc pas d'ADR.

## Architecture

**Éléments touchés (FQN) :** aucun. Le change ne touche que des documents et des tests.

**Relations ajoutées / retirées :** aucune.

## Risks / Trade-offs

- [Un écran de la plateforme ou du dépôt change] → le texte nomme peu de libellés, et ceux du
  redéploiement et du réétablissement viennent de l'épreuve ou du texte déjà éprouvé.
- [Les colonnes « Où le lire » et le remplacement de l'adresse d'un compte n'ont pas été éprouvés] →
  ils restent généraux ; la prochaine épreuve les jugera.
- [La fiche nomme désormais l'adresse autorisée] → elle reste chez le client, dans un espace à lui.
