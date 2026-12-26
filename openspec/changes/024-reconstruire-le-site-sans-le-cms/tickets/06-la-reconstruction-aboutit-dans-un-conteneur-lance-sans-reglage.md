# 06 — La reconstruction aboutit dans un conteneur lancé sans réglage

**Bloqué par :** —
**Vérif :** observé
**Fichiers :** `scripts/reconstruire.mjs`, `docs/cahier-de-test.md`

## Ce que ça livre

L'épreuve de réversibilité (ticket 05, § 54 du cahier, CT-54.1) a montré que `npm run reconstruire`
est refusé dans un conteneur Docker lancé sans réglage : `fetch failed … connect ECONNREFUSED
127.0.0.1:<port>`, aucun site produit. La procédure promet pourtant de ne demander que git, Node et
npm. Un tiers qui la suit dans un conteneur, le cas le plus probable pour un environnement neuf,
bute sur un message qui ne nomme ni Docker ni IPv6.

Après ce ticket, la commande aboutit dans ce conteneur, sans rien demander à celui qui la lance.

**Ce que ce ticket livre :**

- `scripts/reconstruire.mjs` lance la construction avec le réglage de Node
  `--dns-result-order=ipv4first`, de sorte que `localhost` y désigne d'abord `127.0.0.1`.
- Le § 54 du cahier de test porte le rejeu de CT-54.1 dans un conteneur lancé sans réglage.

**État du code.** Pendant `astro build`, `@astrojs/cloudflare` 14.3.0 ouvre un serveur local sur
`localhost` avec un port libre, puis l'appelle par `http://localhost:<port>`. Dans l'image
`node:22-bookworm` lancée par Docker 29.10.1 sans réglage, `/etc/hosts` donne `::1` en premier pour
`localhost` : le serveur écoute sur `::1`, l'appel part vers `127.0.0.1` et il est refusé. Rejoué le
2026-12-26 avec un programme Node de dix lignes qui écoute sur `localhost` puis s'appelle : refusé
sans réglage, abouti avec `NODE_OPTIONS=--dns-result-order=ipv4first`, abouti avec IPv6 coupé
(`--sysctl net.ipv6.conf.all.disable_ipv6=1`). `scripts/reconstruire.mjs` lance aujourd'hui
`npm run build` par `spawnSync`, avec l'environnement du poste tel quel.

**Décisions à respecter.**

- Le réglage est posé par la commande de reconstruction seule, dans l'environnement qu'elle donne à
  la construction. `npm run build`, la mise en ligne et la configuration d'Astro ne changent pas.
- Un `NODE_OPTIONS` déjà posé par celui qui lance la commande est gardé : le réglage s'y ajoute, il
  ne le remplace pas.
- La reconstruction reste la construction ordinaire dont on ne garde que les pages publiques
  (ticket 01) : ni mode de construction propre, ni retouche de l'adaptateur de la plateforme.
- `RECONSTRUIRE.md` ne change pas : le tiers n'a aucun geste de plus à faire.
- La preuve est un rejeu complet, pas le programme de dix lignes : un site jetable du banc
  (`scripts/batir-site-jetable.mjs`) ou un clone de dépôt de client, reconstruit par `npm ci` puis
  `npm run reconstruire` dans `node:22-bookworm` lancé sans réglage, sans compte ni clé. Le rejeu se
  joue une fois sans le correctif (refus attendu) et une fois avec (site produit).
- Si le rejeu complet est encore refusé avec le réglage, le dire et s'arrêter : c'est une décision à
  part, pas une ligne de ce ticket.

**Hors périmètre.** Les fichiers de script de l'administration que garde `site-reconstruit/_astro/` :
l'exigence du change a été resserrée sur « aucune page de l'administration », rien n'est élagué.
L'arrivée du dépôt par un accès en lecture seule (second écart du § 54). Une reconstruction hors
réseau. Tout autre environnement que le conteneur Docker lancé sans réglage.

**Références.** `docs/cahier-de-test.md` § 54 (CT-54.1), ticket 01 du change, `design.md` (D3, D4),
fiche `docs/chantiers/en-attente/2026-12-26-suites-epreuve-de-reversibilite.md`.

## Critères

- [ ] Quand la commande de reconstruction est lancée dans un environnement où `localhost` désigne d'abord l'adresse IPv6 de la machine, comme un conteneur Docker lancé sans réglage, elle aboutit, sans réglage à faire par celui qui la lance   (SC-06a)
