## Context

Voir `proposal.md` — Why pour la motivation. Constats relevés sur `main` (`0b8139d`).

- La session est une ligne de `sessions` dont l'`id` est le jeton du cookie `__Host-session` (ADR-0001).
  `verifierSession` juge la présence de la ligne et son âge ; supprimer la ligne ferme la session.
- `enteteCookieSession` est le seul lieu qui compose l'en-tête `Set-Cookie` de la session (`I13`).
- `GabaritCadre.astro` enveloppe tous les écrans gardés, hors l'aperçu et l'accueil, qui ne fait que
  renvoyer. L'écran de connexion, l'entrée par code de secours et la page introuvable n'en usent pas.
- Le menu est rendu deux fois : dans la barre latérale et dans le tiroir. SC-03c du change 005 interdit
  tout formulaire et tout bouton dans le menu de la barre.
- La politique de sécurité porte `form-action 'self'` : un formulaire de même origine passe, sans script.

## Goals / Non-Goals

**Goals :**

- Que la session cesse d'exister sur le serveur, et pas seulement dans le navigateur.
- Que le geste marche sans script et sans nouvelle surface d'attaque.

**Non-Goals :**

- Compter, montrer ou fermer les sessions ouvertes ailleurs (ADR-0001).
- Un jeton anti-forgerie dédié (ADR-0011).

## Decisions

**D1 — Un formulaire `method="post"` rendu par le serveur, vers `/admin/deconnexion`.** Seul un POST
ferme la session : un GET ramène à l'accueil et n'écrit rien. Une demande forgée depuis un autre site est refusée par le contrôle
d'origine d'Astro, et le cookie `SameSite=Strict` ne l'accompagnerait pas (ADR-0011).

*Alternative écartée — un lien.* Un GET changerait l'état ; un préchargement fermerait la session.

*Alternative écartée — un îlot et `fetch`.* Un script de plus pour un geste que le navigateur sait faire.

**D2 — La ligne est supprimée d'après le jeton du cookie, sans juger l'âge de la session.** Qui porte le
jeton porte la session. Une session expirée perd donc aussi sa ligne, et la réponse est la même avec, sans
ou après session : un renvoi 303 vers `/admin/connexion`, cookie effacé. La route n'appelle pas
`verifierSession`, qui repousserait l'échéance d'une session qu'on ferme ; elle importe son module
(ADR-0007, `I6`) et n'expose rien.

**D3 — L'effacement du cookie dérive de sa pose.** `enteteCookieSessionEffacee` reprend
`enteteCookieSession` avec une valeur vide et ajoute `Max-Age=0`. Les attributs ne peuvent pas diverger, et
`I13` tient : un seul lieu compose cet en-tête. Un cookie `__Host-` dont l'effacement n'a ni `Secure` ni
`Path=/` est ignoré par le navigateur.

**D4 — Le cookie n'est effacé qu'après la suppression de la ligne.** Si la base échoue, le cookie reste et la
réponse est un écran (503) qui dit que la déconnexion n'a pas pu se faire et offre de recommencer. Cet écran
ne lit pas la base. Effacer le cookie seul montrerait l'écran de connexion alors que la session vivrait
encore. L'adaptateur de session ne retient pas l'échec de la préparation de sa table, comme
`src/platform/auth/code-de-secours.ts` : sinon, une panne passagère au premier accès ferait échouer tous les
appels suivants du même processus.

**D5 — Le geste est posé hors du menu, après lui.** Dans la barre, il suit le menu et le bouton de repli,
hors du repère « Menu de l'administration », qui ne porte que la navigation. Dans le tiroir, il suit les
rubriques. Un filet le sépare. Il prend l'apparence d'une rubrique inactive, sans couleur d'alerte : il ne
détruit rien. Repliée, la barre n'en garde que l'icône, avec le libellé en infobulle, comme les rubriques.

*Alternative écartée — dans la barre du haut.* Sur un téléphone, elle porte déjà le menu, le logo, l'état de
la publication et « Publier ».

*Alternative écartée — en bas de la barre latérale.* La barre suit la hauteur de la page : sur un écran
long, le geste serait hors de vue.

**D6 — Les classes communes aux rubriques et au geste sortent dans `src/admin/classes-menu.ts`.** Elles
portent l'infobulle du rail ; les recopier les ferait diverger.

**D7 — Tout écran de l'administration répond en `Cache-Control: no-store`, posé par le middleware.** Le
middleware de l'ADR-0008 voit déjà toute réponse sous `/admin` ; il l'ajoute aux réponses HTML. Un écran neuf
ne peut pas l'oublier. Les octets d'une image et les réponses JSON gardent la politique de leur route. `I11`
réserve à ce fichier quatre en-têtes nommés, dont `Cache-Control` n'est pas : les écrans qui le posaient déjà
n'ont pas à changer.

*Alternative écartée — le gabarit du cadre.* Il ne couvre ni l'aperçu, ni l'écran du nouveau code de secours.

*Alternative écartée — chaque page gardée.* C'est l'oubli déjà constaté sur les écrans des demandes.

**Conformité.** ADR-0001 : il exclut de constater ou de fermer une session ouverte ailleurs, pas de fermer la
sienne. ADR-0006, `I4` : aucune directive `client:*`. ADR-0007, `I6` : garde importé.
ADR-0004, ADR-0008, `I11` : en-têtes de l'administration posés par le middleware. ADR-0011, `I13` :
ci-dessus. ADR-0015, `I14` : aucune couleur littérale. Aucune décision structurante : pas d'ADR proposé.

## Architecture

**Éléments touchés (FQN) :** `colibri-cms.worker.routes`, `colibri-cms.worker.admin`,
`colibri-cms.worker.platform`.

**Relations ajoutées / retirées :** aucune ; aucun `.c4` n'est édité.

## Risks / Trade-offs

- [Un écran gardé déjà affiché dans un autre onglet y reste lisible] → tout geste qui atteint le serveur est
  renvoyé vers la connexion. Comportement existant à l'expiration d'une session.
- [`no-store` fait redemander l'écran à chaque « Précédent »] → quelques lectures de base de plus, pour une
  seule utilisatrice ; « Publier » et « Adresse e-mail » le faisaient déjà.
- [Une saisie non enregistrée est perdue] → comme en changeant de rubrique.

## Migration Plan

Aucune migration. Retour arrière : revenir à la version précédente.

## Open Questions

Aucune. Offrir le geste et sa forme ont été arbitrés par l'humain.
