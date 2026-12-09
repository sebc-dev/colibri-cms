# 04 — L'inventaire de livraison relève l'horaire du déclencheur hebdomadaire en service

**Bloqué par :** 03
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/inventaire.ts`, `src/platform/instance/plateforme-de-livraison.ts`, `tests/unit/inventaire-de-livraison.test.ts`, `tests/static/inventaire-statique.test.ts`, `docs/architecture/context.c4`, `docs/livraison.md`

## Ce que ça livre

Chaque semaine, l'instance vérifie que la clé du dépôt est encore acceptée ; un déclencheur de la
plateforme lance ce passage. L'inventaire de livraison dit aujourd'hui « Déclencheur : non relevé ».
Après ce ticket, il porte l'horaire réellement en service dans le compte du client, lu sur la
plateforme. Un horaire changé à la main dans le tableau de bord, comme pendant l'épreuve de
livraison de décembre 2026, se voit alors à l'inventaire.

**État du code.** Le geste `inventaire` passe un déclencheur nul à la composition, qui écrit « non
relevé ». Le nom du Worker, `colibri-cms`, commun à toutes les instances, n'est écrit que dans
`wrangler.astro.jsonc` ; aucune constante ne le porte sous `src/platform/instance/`, où
`NOM_DE_LA_BASE` porte déjà le nom de la base.

**Ce que ce ticket livre** :

- Une lecture de plus, par l'accès `interroger` et la clé de l'intégrateur :
  `GET /accounts/<compte>/workers/scripts/<nom du Worker>/schedules`, dans le compte du fichier
  d'instance. Forme confirmée le 2026-12-08 dans la référence de l'API de Cloudflare : la réponse
  range les horaires dans `result.schedules`, chacun avec un champ `cron` ; la permission « Workers
  Scripts » en lecture suffit.
- Une constante `NOM_DU_WORKER`, à côté de `NOM_DE_LA_BASE` ; un test statique vérifie qu'elle vaut
  le `name` de `wrangler.astro.jsonc`.
- La réponse est lue strictement : une forme non reconnue, ou une lecture qui échoue, arrête le
  geste en nommant cette lecture, sans écrire d'inventaire.
- La composition de l'inventaire reçoit une liste d'horaires. Elle écrit chaque horaire tel que la
  plateforme le rend ; une liste vide donne « aucun déclencheur en service ». La mention « non
  relevé » disparaît pour le déclencheur.
- Le modèle d'architecture gagne la relation qui manquait pour le geste `inventaire` : dans
  `docs/architecture/context.c4`, `integrateur -> colibri-cms.worker 'relève l'inventaire de
  livraison (noms des clés, déclencheur), en membre retiré à la livraison'`, avec son commentaire de
  trace, validée par `likec4 validate --no-layout --json --project colibri-cms docs/architecture`.
- `docs/livraison.md` (geste 6) : la clé de l'intégrateur porte deux permissions en lecture,
  « Account Settings » et « Workers Scripts ».

**Tests.** Unité sur la composition et sur le geste, l'accès `interroger` doublé par des réponses
enregistrées. Oracle : la ligne « Déclencheur » du fichier produit, ou le message d'échec. Cas
limites : un horaire ; plusieurs horaires ; aucun ; réponse qui n'est pas du JSON ; réponse dont
`success` est faux ; `result` sans `schedules` ; un horaire sans champ `cron`.

**Hors périmètre** : comparer l'horaire en service à celui que le dépôt prévoit ; traduire
l'horaire en jour et heure lisibles ; corriger l'horaire.

**Références** : ADR-0021, ADR-0034, ADR-0035 (`docs/adr/`), `docs/architecture.md`,
`docs/livraison.md`.

## Critères

- [x] L'inventaire produit sur une instance dont le déclencheur hebdomadaire est en service porte l'horaire de ce déclencheur, tel que la plateforme le rend pour le compte du fichier d'instance   (SC-04a)
- [x] L'inventaire produit sur une instance qui n'a aucun déclencheur en service dit qu'aucun déclencheur n'est en service   (SC-04b)
- [x] Quand la lecture de l'horaire du déclencheur échoue ou rend une réponse illisible, le geste échoue en nommant cette lecture et aucun inventaire n'est écrit   (SC-04c)
