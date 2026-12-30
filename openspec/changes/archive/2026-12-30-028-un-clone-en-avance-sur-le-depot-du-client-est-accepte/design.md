## Context

Voir `proposal.md` — Why pour la motivation. Constats relevés sur `main` (`c9100b1`).

- `jugerLaTeteDeLOrigine` (`src/platform/instance/depot-du-client.ts`) compare l'enregistrement rendu
  par `git ls-remote --heads origin main` à celui du clone. Tout enregistrement différent rend l'état
  `en-retard`, avec l'enregistrement de l'origine.
- `verifierQueLeCloneEstAJour` (`src/platform/instance/preparation-du-depot.ts`) arrête la préparation
  sur cet état, avant toute écriture.
- La spec vivante `mise-a-jour-d-instance` ne demande de refuser qu'un clone « auquel manque un
  enregistrement que le dépôt du client a reçu ». Le code refuse davantage que la spec.
- Rejoué sur de vrais dépôts le 2026-12-30 (issue #470) : le refus à tort se produit, avec ou sans
  panne préalable. La correction de D1, essayée hors du dépôt, fait aboutir le cas, et un clone
  réellement en retard reste refusé.

## Goals / Non-Goals

**Goals :**

- Accepter un clone en avance, sans rien céder de la protection de ce que l'éditrice a publié.
- Garder au caractère près le message du refus d'un clone en retard.

**Non-Goals :**

- Rapprocher le clone du dépôt du client à la place de la personne qui livre (`fetch`, `pull`).
- Distinguer dans le message un clone en retard d'un clone qui a divergé.
- La ligne « À envoyer » du message final.

## Decisions

**D1 — Sur une tête d'origine différente, la préparation demande à git si elle est un ancêtre du
clone.** `git merge-base --is-ancestor <enregistrement de l'origine> HEAD` : au code 0, le clone porte
tout ce que le dépôt du client a reçu, et la préparation se poursuit. À tout autre code, elle refuse
comme aujourd'hui. Le code 1 dit que l'enregistrement n'est pas un ancêtre (clone en retard ou
divergent) ; git rend un autre code non nul quand le clone ne connaît pas cet enregistrement, ce qui
est le cas d'un clone en retard qui n'a rien récupéré. La question n'est posée que si les têtes
diffèrent : le chemin d'un clone à jour ne lance aucune commande de plus.

*Alternative écartée — juger dans la fonction pure `jugerLaTeteDeLOrigine`.* Elle ne voit que deux
enregistrements ; l'ascendance demande l'historique, donc git.

*Alternative écartée — corriger seulement les messages.* Le refus resterait, et la promesse du rejeu
après un arrêt sur la branche des images resterait fausse dans ce cas.

*Alternative écartée — récupérer l'origine avant de juger.* L'outil écrirait dans le clone avant
d'avoir accepté de le faire, et l'absence d'un enregistrement dans le clone suffit à dire qu'il lui
manque.

**D2 — Une commande introuvable ou une lecture qui échoue ne vaut jamais « en avance ».** Seul le
code 0 d'une commande trouvée fait poursuivre. Une commande absente suit le chemin des commandes
introuvables, déjà posé.

**D3 — La preuve est à deux niveaux.** Dans `workerd`, des réponses fabriquées : un test par scénario
du delta. Au banc `scripts/batir-site-jetable.mjs`, sur de vrais dépôts : un clone en avance d'un
enregistrement non envoyé, sur lequel la préparation rejouée aboutit ; le cas du clone en retard, déjà
au banc, reste vert sans retouche.

**Conformité.** Aucun ADR accepté n'est contredit. Invariant `I1` : aucun import nouveau entre zones.
Aucune décision structurante : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.platform` (sous-dossier `instance`, un module
existant).

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Un clone en avance porte des enregistrements que personne n'a relus] → ce sont ceux que l'outil ou
  la personne qui livre a posés sur son poste ; ils partiront au prochain envoi, que l'outil ne fait
  jamais lui-même.
- [La préparation pose un enregistrement de plus sur un clone déjà en avance] → c'est le comportement
  voulu d'une version préparée après une autre non envoyée ; le contrôle de la suite des versions
  s'applique toujours.

## Migration Plan

Aucune migration : l'outil est lancé depuis un clone du produit. Retour arrière : revenir à la version
précédente de l'outil.

## Open Questions

Aucune.
