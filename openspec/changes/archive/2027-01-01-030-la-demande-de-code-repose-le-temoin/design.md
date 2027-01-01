## Context

Voir `proposal.md` — Why pour la motivation. Constats relevés sur `main` (`057b699`).

- `src/pages/admin/connexion.astro` pose le cookie `identifiant-appareil` au GET seulement, s'il manque,
  avec la durée de vie d'un code (`DUREE_DE_VIE_CODE_SECONDES`, quinze minutes).
- Au POST d'une adresse sans ce cookie, tout le traitement est sauté : ni recherche de l'adresse, ni
  écriture, ni annonce du plafond. La réponse attend le plancher, puis rend l'écran ordinaire.
- L'en-tête du fichier justifie l'absence de pose au POST : le cookie « ne le serait que pour l'adresse
  autorisée et sa seule présence la trahirait ». La raison suppose une pose qui dépend de l'adresse.
- Le seuil par origine (ADR-0028) se juge en tête de toute soumission, avant de lire l'adresse.

## Goals / Non-Goals

**Goals :**

- Qu'une demande de code aboutisse quel que soit l'âge de la page qui l'envoie.
- Que la réponse n'apprenne toujours rien sur l'adresse soumise.

**Non-Goals :**

- Changer la pose à l'affichage, la durée de l'identifiant ou les textes.
- Reconnaître un code saisi sans identifiant : la liaison à l'appareil (ADR-0001, FR-120) l'interdit.

## Decisions

**D1 — La pose précède toute lecture de l'adresse.** Dans la branche d'une demande d'adresse traitée, le
cookie est posé avant de chercher si l'adresse est autorisée, et hors du `try` qui couvre la base. Ni
l'adresse, ni le plafond, ni une erreur de la base ne peuvent donc décider de sa présence. C'est ce qui
fait tomber la raison historique de ne pas le poser au POST.

**D2 — Valeur neuve si l'identifiant manque, même valeur sinon.** Dans les deux cas l'en-tête est émis,
avec les mêmes attributs et la durée entière. Garder la valeur préserve ce qui en dépend : l'annulation
du code précédent du même appareil, et deux onglets qui partagent leur identifiant.

*Alternative écartée — ne poser qu'en cas d'absence.* L'identifiant pourrait encore s'éteindre avant le
code : page ouverte depuis quatorze minutes, code demandé, identifiant perdu une minute plus tard.

*Alternative écartée — une valeur neuve à chaque demande.* Le code précédent de l'appareil ne serait
plus annulé, et un second onglet perdrait le sien.

*Alternative écartée — dire à l'éditrice de rouvrir la page.* Un geste de plus, pour un état que le
site sait réparer seul. Arbitré par l'humain.

**D3 — Rien n'est posé hors d'une demande d'adresse traitée.** Au-delà du seuil ou en panne du comptage,
la réponse ne dépend pas de ce qui est soumis, adresse ou code : elle n'émet aucun identifiant. Une
soumission de code n'en émet pas non plus : un identifiant neuf n'ouvrirait pas le code saisi.

**D4 — L'égalité se vérifie hors la valeur de l'identifiant.** Sans identifiant au départ, deux réponses
portent deux valeurs tirées au hasard, sans rapport avec l'adresse. Les tests comparent tout le reste :
corps, champs d'en-tête, attributs du cookie.

**Conformité.** ADR-0001 : le code reste lié au navigateur demandeur. ADR-0007 : la route garde l'import
du garde de session. ADR-0028 : le seuil se juge toujours en premier. Invariant `I13` : il porte sur le
cookie de session, que ce change ne touche pas. Aucun ADR accepté ni invariant n'interdit la pose au
POST. Aucune décision structurante : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.routes`.

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [La réponse répète une valeur envoyée par le navigateur] → elle ne revient qu'à celui qui l'a envoyée,
  encodée par Astro, et n'ouvre rien sans le code reçu par e-mail.
- [Deux demandes simultanées sans identifiant en reçoivent deux] → le navigateur garde le dernier ; la
  demande suivante le réutilise. Cas rare, réparé par une nouvelle demande.

## Migration Plan

Aucune migration. Retour arrière : revenir à la version précédente.

## Open Questions

Aucune. Reposer l'identifiant et traiter la demande a été arbitré par l'humain.
