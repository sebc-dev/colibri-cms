# ColibriCMS — Architecture

Le cap durable de la **structure** du code : les cinq zones, le sens des dépendances, et les
invariants `I1`–`I20` que le code s'interdit de franchir. C'est une synthèse de ce qu'un contrôle
pourrait prendre en défaut, pas un design — aucun schéma de table, aucune signature. La structure
elle-même — conteneurs, composants, relations — est le modèle LikeC4 de
[`architecture/`](./architecture/README.md).

> **Le *pourquoi* n'est pas ici.** Chaque invariant existe pour une raison figée dans un **ADR**
> (`docs/adr/`, cité par son numéro 2.x quand la décision est promue ; sinon en attente de
> promotion dans `docs/adr/_candidates/`). La colonne **« Fondé par »** de la table le nomme, sous
> l'une ou l'autre forme. Ce document dit *ce que* le code doit tenir ; l'ADR dit *pourquoi*. Ne pas
> rejuger un invariant ici : l'arbitrage vit dans l'ADR.
>
> **Source.** `I1`–`I10` sont repris de [`docs/legacy/1.x/archi.md`](./legacy/1.x/archi.md)
> (invariants de structure), lui-même tracé vers le PRD et la Stack du cycle 1.x ; `I11`–`I13` sont
> nés en 2.x, d'ADR promus. À ne pas confondre avec les invariants **commerciaux** `I1`–`I6` du
> [socle de livraison](./legacy/socle-de-livraison.md) — aucun rapport de numérotation.

## Vue d'ensemble

Application web à instance unique par site, servie par **un seul Worker** : un site pré-rendu
(Astro) et une administration cohabitent dans un même dépôt et derrière une **même origine**. Le
déploiement unique interdit de tenir une frontière par le déploiement : elle se tient de l'intérieur
du dépôt, par le **placement des fichiers** et le **sens des imports**.

- **Style macro** — monolithe modulaire à cinq zones.
- **Style micro** — ports et adaptateurs allégés : `core/` déclare ce dont il a besoin, `platform/`
  le fournit, la route assemble les deux à chaque requête (ce que `workerd` impose déjà).
- Le rendu d'un emplacement éditable n'existe qu'en **un lieu**, atteint par le publié comme par
  l'aperçu.

| Zone | Chemin | Ce qu'elle porte |
|---|---|---|
| `site/` | `src/site/` | gabarits et composants propres au site publié |
| `admin/` | `src/admin/` | l'application d'administration |
| `render/` | `src/render/` | le rendu des emplacements éditables, partagé par le publié et l'aperçu |
| `core/` | `src/core/` | la logique métier, sans framework ni plateforme |
| `platform/` | `src/platform/` | les adaptateurs : D1, envoi d'e-mail, GitHub, session |
| — | `src/pages/` | **pas une zone** : la surface de routage imposée par Astro (un fichier = une URL) ; les routes y sont minces et délèguent à leur zone |

## Caractéristiques servies

- **C1 — Reconstructibilité sans le produit** : le graphe d'imports du site publié n'atteint jamais
  la base ; un build depuis les seuls fichiers plats produit le site.
- **C2 — Confinement de l'origine commune** : un seul lieu où du HTML brut est rendu ; garde de
  session tenu par le placement des routes ; surface publique close.
- **C3 — Fidélité de l'aperçu** : un seul jeu de composants de rendu, atteint identiquement par les
  deux entrées.
- **C4 — Uniformité de la flotte** : toute valeur d'instance qui peut vivre dans les fichiers tient
  en un seul fichier ; hors contenu, le diff entre deux dépôts est vide.
- **C5 — Testabilité sans plateforme** : la logique métier s'instancie et se vérifie sans base, sans
  HTTP, sans Worker.

## Invariants

Le sens des dépendances est **unique et descendant**. Toute arête hors de cette matrice est
interdite :

```
src/pages/    → toutes
src/site/     → src/render/, src/core/
src/admin/    → src/render/, src/core/, src/platform/
src/render/   → src/core/
src/platform/ → src/core/
src/core/     → aucune
```

| Id | Règle | Éléments (FQN) | Classe | ADR |
|---|---|---|---|---|
| I1 | Le sens des dépendances entre zones suit la matrice ci-dessus ; toute autre arête est interdite | colibri-cms.worker.routes, colibri-cms.worker.site, colibri-cms.worker.admin, colibri-cms.worker.render, colibri-cms.worker.platform, colibri-cms.worker.core | 1 sens des dépendances | — |
| I2 | Aucun fichier de `src/core/` n'importe `astro`, `svelte`, `@astrojs/*` ni `cloudflare:*` | colibri-cms.worker.core | 8 isolation du framework | — |
| I3 | `src/render/index.ts` est le seul chemin de `src/render/` importé depuis l'extérieur ; le gabarit `src/site/page.astro` en est l'unique importateur, et il est importé par la route publiée `src/pages/[...slug].astro` **comme** par la route d'aperçu `src/pages/admin/apercu/[...slug].astro` | colibri-cms.worker.render, colibri-cms.worker.site, colibri-cms.worker.routes | 7 visibilité / surface d’API | 0024 |
| I4 | Aucun fichier `.astro` sous `src/admin/` ne porte de directive `client:*` | colibri-cms.worker.admin | 9 usages prohibés | 0006 |
| I5 | `{@html}` et `set:html` n'apparaissent que sous `src/render/markdown/` | colibri-cms.worker.render, colibri-cms.worker.site, colibri-cms.worker.admin | 5 placement | — |
| I6 | Toute route sous `src/pages/api/` ou `src/pages/admin/`, hors `src/pages/api/public/`, importe le garde de session `src/platform/session/index.ts` ; aucun fichier de `src/pages/api/public/` ne lit un corps `multipart` | colibri-cms.worker.routes, colibri-cms.worker.platform | 3 règles de couches | 0007 |
| I7 | L'identifiant de l'objet porteur du compteur de fréquence dérive d'une constante littérale ; aucun `idFromName` de `src/platform/frequence/` ne reçoit une valeur issue d'une requête | colibri-cms.worker.platform | 11 connascence statique | — retiré par 0028 |
| I8 | Les valeurs d'instance qui vivent dans les fichiers (domaine, adresse d'expéditeur, dépôt de publication, identifiant du compte de la plateforme) ne figurent que dans `instance.json`, à la racine ; aucun autre fichier versionné hors contenu ne les porte | colibri-cms | 5 placement | 0034 |
| I9 | Les préfixes que la publication peut écrire sont déclarés dans la constante `PREFIXES_AUTORISES` de `src/core/publication/prefixes.ts`, seul porteur, et `.github/` n'y figure pas | colibri-cms.worker.core | 5 placement | 0025 |
| I10 | La configuration Astro lit `instance.json` pour les valeurs qu'`I8` y loge ; aucune n'y est écrite en dur. La configuration du déploiement est **hors périmètre** : elle ne porte que des liaisons de plateforme | colibri-cms | 11 connascence statique | — retiré par 0034 |
| I11 | Les quatre en-têtes de sécurité de l'administration — `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` — sont posés par le seul `src/platform/entetes/middleware.ts`, inscrit par le hook `addMiddleware` dans `astro.config.ts` ; aucun gabarit ni aucune route sous `src/pages/admin/` ou `src/admin/` n'en pose lui-même | colibri-cms.worker.platform, colibri-cms.worker.routes, colibri-cms.worker.admin | 5 placement | 0008 |
| I12 | La directive `script-src` de la politique d'administration vaut `'self'` seul — jamais `'unsafe-inline'`, jamais `'unsafe-eval'`, jamais un hôte tiers ; la seule tolérance d'*inline* de toute la politique est `style-src-attr 'unsafe-inline'` | colibri-cms.worker.platform | 9 usages prohibés | 0010, 0004 |
| I13 | L'en-tête `Set-Cookie` de la session n'est composé qu'en un lieu — `enteteCookieSession` de `src/platform/session/index.ts` — avec le préfixe `__Host-`, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Strict` ; aucune route ne compose le sien | colibri-cms.worker.platform, colibri-cms.worker.routes | 5 placement | 0011, 0001 |
| I14 | Aucune valeur de couleur littérale (`#…`, `rgb(…)`, `oklch(…)`) dans un fichier de `src/admin/` hors `src/admin/admin.css`, seul porteur des tokens de l'administration ; cette feuille n'importe aucune URL d'une autre origine | colibri-cms.worker.admin | 5 placement | 0015 |
| I15 | La directive `font-src` de la politique d'administration vaut `'self'` seul — jamais un hôte tiers, jamais `data:` | colibri-cms.worker.platform | 9 usages prohibés | 0016 |
| I16 | Aucun fichier sous `src/site/` ni `src/render/` n'est un composant `.svelte` ni ne porte de directive `client:*` : le site public n'a pas d'îlot, son seul script est un module externe servi par le site | colibri-cms.worker.site, colibri-cms.worker.render | 9 usages prohibés | 0029 |
| I17 | Aucun fichier de `src/` ni de `migrations/` ne contient `ignore_check_constraints` : la base vérifie toujours ses contraintes, dont celle qui refuse qu'une demande retirée garde une donnée du visiteur | colibri-cms.worker, colibri-cms.d1 | 9 usages prohibés | 0030 |
| I18 | L'adresse de l'API Cloudflare (`api.cloudflare.com`) n'apparaît dans aucun fichier de `src/` hors de `src/platform/adresses-cloudflare/` : la clé des adresses de destination et ses appels vivent en un seul lieu | colibri-cms.worker.platform | 5 placement | 0033 |
| I19 | `instance.json` n'est lu que par le module de `src/platform/instance/` : la configuration Astro et le script qui dérive la configuration de déploiement passent par lui. Les fichiers de déploiement versionnés (`wrangler*.jsonc`) ne portent ni `routes`, ni `account_id`, ni `database_id` | colibri-cms, colibri-cms.worker.platform | 5 placement | 0034 |
| I20 | Aucun fichier de `migrations/` numéroté après `0017` ne contient `drop table`, `drop column`, `rename` ni `delete from`, et aucun n'y ajoute par `add column` une colonne `not null` sans `default` : une mise à niveau de la base ne fait qu'ajouter | colibri-cms.d1 | 9 usages prohibés | 0037 |

La colonne **ADR** suit la grille du plugin `scd-spec-dev` : un numéro rend l'invariant **opposable**
(une violation dans un diff est bloquante en review, sauf dérogation déclarée au ticket) ; `—` en fait un
**candidat**, cité en suggestion seulement. Les éléments sont ceux du modèle LikeC4
([`architecture/`](./architecture/README.md)) ; `colibri-cms` seul désigne les fichiers de la racine
(`instance.json`, `astro.config.ts`), qu'aucun `sourceDir` ne couvre.

### Traces et fondements

| Id | Trace observable | Fondé par |
|---|---|---|
| I1 | une ligne d'import dont la source et la cible violent la matrice | candidat `sens-descendant-des-dependances-entre-zones` |
| I2 | une ligne d'import dans un fichier de `src/core/` | candidat `core-sans-framework-ni-plateforme` |
| I3 | chemin importé hors de `src/render/` ; absence de l'import du gabarit dans l'une des deux routes — *(porteur non encore posé : à honorer dès que la zone existe)* | ADR-0024 |
| I4 | la directive, dans un gabarit sous `src/admin/` | ADR-0006 |
| I5 | l'occurrence, hors du chemin autorisé | candidat `html-brut-confine-au-rendu-markdown` |
| I6 | absence de cet import ; appel de `request.formData()` sous `src/pages/api/public/` | ADR-0007 |
| I7 | l'argument de `idFromName`, dans `src/platform/frequence/` — *(porteur non encore posé : à honorer dès que la zone existe)* | candidat `objet-de-frequence-nomme-par-une-constante` — **retiré par ADR-0028** : le compteur vit en D1, aucun objet n'est nommé |
| I8 | l'occurrence de l'une de ces quatre valeurs, hors d'`instance.json` | ADR-0034 |
| I9 | la valeur de `PREFIXES_AUTORISES` — *(porteur non encore posé : à honorer dès que la zone existe)* | ADR-0025 |
| I10 | la lecture d'`instance.json`, dans `astro.config.*` | candidats `configurations-lisent-le-fichier-d-instance` + `invariant-i10-restreint-a-la-configuration-astro` — **retiré par ADR-0034** : `I19` le remplace, la configuration de déploiement effective dérive désormais le domaine du fichier d'instance |
| I11 | l'appel à `addMiddleware`, dans `astro.config.ts` ; un `headers.set` portant l'un de ces quatre noms, hors de `src/platform/entetes/middleware.ts` | ADR-0008 |
| I12 | la valeur de `POLITIQUE_DE_SECURITE`, dans `src/platform/entetes/middleware.ts` | ADR-0010, ADR-0004 |
| I13 | les cinq attributs, en chaînes littérales, dans `src/platform/session/index.ts` ; un `Set-Cookie` de session dont la valeur ne vient pas de `enteteCookieSession` | ADR-0011, ADR-0001 |
| I14 | l'occurrence de la valeur, hors de `src/admin/admin.css` ; un `@import` d'une URL absolue dans `src/admin/admin.css` | ADR-0015 |
| I15 | la valeur de `POLITIQUE_DE_SECURITE`, dans `src/platform/entetes/middleware.ts` | ADR-0016 |
| I16 | un fichier `.svelte`, ou la chaîne `client:` dans un gabarit, sous `src/site/` ou `src/render/` | ADR-0029 |
| I17 | l'occurrence de `ignore_check_constraints`, sous `src/` ou `migrations/` | ADR-0030 |
| I18 | l'occurrence de `api.cloudflare.com`, sous `src/` hors de `src/platform/adresses-cloudflare/` — *(porteur non encore posé : à honorer dès que la zone existe)* | ADR-0033 |
| I19 | la chaîne `instance.json` dans un appel de lecture hors de `src/platform/instance/` ; l'une des trois clés dans un fichier `wrangler*.jsonc` versionné — *(porteur non encore posé : `astro.config.ts` lit encore le fichier lui-même jusqu'au change 020)* | ADR-0034 |
| I20 | l'occurrence de l'une de ces instructions, ou d'un `add column … not null` sans `default`, dans un fichier de `migrations/` au numéro supérieur à `0017` — porteur : `src/core/mises-a-niveau/controle.ts`, joué sur `migrations/` par `tests/static/mises-a-niveau-statique.test.ts` | ADR-0037 |

Trois invariants (`I1`, `I2`, `I5`) reposent sur des décisions encore
candidates (`docs/adr/_candidates/`) : ils restent tenus par la CI (`boundaries`, `analyse`), mais la
review ne les oppose qu'en suggestion tant que `/scd-spec-dev:adr` ne les a pas promus — leur promotion,
un par un, rend la colonne ADR et le caractère bloquant. `I7` est **retiré** par ADR-0028 et `I10` par
ADR-0034 : leurs numéros restent morts, et les lignes demeurent pour les renvois qui les citent.

## Ce qui n'est pas un invariant de structure

Hors périmètre par construction — le taire ferait croire le contraire :

- **FR-117** (aucun terme de développeur dans l'interface) relève du jugement, vérifié au niveau des
  specs, pas d'un grep.
- **Contrats de comportement runtime** : SC-004 (mise en ligne < 5 min), SC-005 (Lighthouse ≥ 95),
  l'expiration des sessions (FR-118), la durée d'un bail de publication — ce sont des `SC`/`FR`.
- **Propriétés holistiques** : « l'aperçu rend exactement le publié », « aucun secret dans le
  fichier d'instance », « la posture de sécurité de l'administration ». `I3`, `I8`, et `I4`, `I11`,
  `I12`, `I13`, `I15` pour la dernière, en tiennent chacun la part structurelle, jamais le tout.
