## Context

Voir `proposal.md` — Why pour la motivation. Constats relevés sur `main` (`237d9a9`).

- `inventaire` (`scripts/livraison.mjs`) compose le nom `inventaire-<jour>.md`, contrôle l'emplacement
  avant les lectures de la plateforme (`exigerLEcriture` : droits du dossier, et du fichier du jour
  s'il existe), puis écrit par `ecrireEnEntier` : un fichier provisoire créé avec des droits réservés
  à son propriétaire, mis en place par un renommage.
- Un renommage remplace la cible sans rien dire. Le contrôle d'avant, lui, exige seulement que le
  fichier du jour, s'il existe, soit modifiable : il prépare le remplacement.
- Les refus de l'emplacement et de l'écriture sont rendus par `src/platform/instance/inventaire.ts`
  (`refusDeLEmplacement`, `refusDEcriture`), dans une forme commune qui finit par « l'inventaire n'a
  pas été écrit ».
- Vérifié par essai le 2026-12-31 : la création d'un lien dur vers un nom déjà pris échoue (`EEXIST`)
  et laisse la cible intacte ; vers un nom libre, elle réussit, et le fichier garde les droits du
  provisoire.

## Goals / Non-Goals

**Goals :**

- Qu'aucun passage du geste ne remplace un inventaire, rempli à la main ou non.
- Que le refus soit dit avant toute lecture de la plateforme quand le fichier est déjà là.

**Non-Goals :**

- Une option qui force le remplacement : retirer ou renommer le fichier est le geste voulu.
- Fusionner un inventaire existant avec le nouveau.
- Changer le nom du fichier.

## Decisions

**D1 — Le contrôle d'avant refuse dès que le nom est pris.** Avant les lectures de la plateforme,
l'outil regarde si l'emplacement porte déjà une entrée au nom du fichier du jour, quelle qu'elle soit
(fichier, dossier, lien, même mort). Si oui, il s'arrête : le message nomme l'emplacement et le
fichier, dit qu'il n'est pas remplacé, et dit de le renommer ou de le retirer puis de relancer. Le
contrôle des droits du dossier reste. Celui des droits du fichier existant n'a plus d'objet.

**D2 — La mise en place ne peut pas remplacer.** L'écriture garde son fichier provisoire, créé avec
des droits réservés à son propriétaire. La mise en place passe du renommage à un procédé qui échoue
si le nom est pris : lien dur du provisoire vers le nom final, puis retrait du provisoire. Un nom pris
entre le contrôle et l'écriture donne le même refus que D1 ; le provisoire est retiré, la cible
intacte.

*Alternative écartée — écrire directement sous le nom final en mode « créer seulement ».* Refuse bien
un nom pris, mais laisse un fichier partiel si l'écriture est interrompue : c'est le défaut que le
provisoire a levé.

*Alternative écartée — contrôler seulement avant les lectures.* Les lectures de la plateforme durent
plusieurs secondes : un fichier posé pendant ce temps serait remplacé.

*Alternative écartée — une option `--remplacer`.* Un geste de plus à expliquer, pour un cas que
`mv` règle, et un risque d'écrasement par habitude.

**D3 — Si le disque ne sait pas faire de lien dur, l'outil le dit.** Un refus du disque à la mise en
place, autre que « nom pris », est rendu par le refus d'écriture existant, avec sa raison ; le
provisoire est retiré. L'outil ne se rabat pas sur un renommage.

**D4 — La preuve est à deux niveaux.** Dans `workerd`, des accès fabriqués : un test par scénario du
delta. Au banc, sur le vrai disque : un inventaire écrit, puis le geste relancé vers le même
emplacement — refus, fichier d'origine intact à l'octet près, aucune lecture de la plateforme, aucun
provisoire resté.

**Conformité.** Aucun ADR accepté n'est contredit. Invariant `I1` : aucun import nouveau entre zones ;
le module `inventaire.ts` n'importe toujours aucun module `node:`. Aucune décision structurante : pas
d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.platform` (sous-dossier `instance`, un module
existant). `scripts/livraison.mjs` n'est pas un élément du modèle.

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Un disque qui refuse les liens durs rend le geste inutilisable à cet emplacement] → le refus est
  expliqué (D3) ; un autre emplacement règle le cas. Les disques usuels d'un poste les acceptent.
- [Des tests existants figent le remplacement] → ils sont retouchés dans le ticket, et nommés : c'est
  le comportement retiré, pas une régression.
- [La personne qui livre relance par habitude et bute sur le refus] → le message dit quoi faire, et le
  guide de livraison le décrit.

## Migration Plan

Aucune migration : l'outil est lancé depuis un clone du produit. Retour arrière : revenir à la version
précédente de l'outil.

## Open Questions

Aucune. Le refus de remplacer a été arbitré par l'humain le 2026-12-31.
