# 05 — La préparation du dépôt du client pose ses enregistrements sous l'identité neutre de la livraison

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/static/depot-du-client-statique.test.ts`, `tests/unit/depot-du-client.test.ts`, `docs/livraison.md`

## Ce que ça livre

Le geste `depot` de l'outil de livraison prépare le dépôt du client et y pose des enregistrements
git, sur la branche principale et sur la branche des images. Après ce ticket, ces enregistrements
portent toujours l'identité neutre de la livraison, comme auteur et comme personne qui les a posés.
Le nom et l'adresse de l'intégrateur, réglés sur son poste, n'entrent plus dans l'historique du
dépôt du client.

**État du code.** La préparation n'emploie l'identité neutre (`Livraison ColibriCMS`,
`livraison@colibri.invalid`) que si aucun nom n'est réglé dans le clone du dépôt du client. Sur un
poste réglé, ce qui est le cas courant, les enregistrements portent l'identité du poste. La
procédure le signale et demande de régler le clone à la main avant `depot`.

**Ce que ce ticket livre** :

- La préparation impose l'identité neutre à chaque enregistrement qu'elle pose, par les variables
  d'environnement de git `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` et
  `GIT_COMMITTER_EMAIL`. Elles l'emportent sur toute configuration, du poste comme du clone, et sur
  les mêmes variables déjà présentes dans l'environnement du poste. Le test conditionnel sur le nom
  réglé disparaît.
- L'identité neutre devient une constante exportée, à côté de la logique de la préparation. Son
  adresse garde le domaine réservé `.invalid`, qu'aucun compte de la forge ne peut posséder : la
  forge n'attribue ces enregistrements à personne.
- `docs/livraison.md` (« À signaler ») perd la consigne de régler `user.name` et `user.email` du
  clone avant `depot`.

**Tests.** Mode `test` : le geste `depot` lance le vrai git, joué avant les tests par le script qui
bâtit les dépôts jetables et consigne leur état ; un test statique juge ce résultat. Ce ticket
étend ce relevé : le script règle une identité de poste factice (dans le clone jetable et par les
variables d'environnement de git), joue `depot`, puis consigne l'auteur et la personne qui a posé
chaque enregistrement des deux branches. Oracle : ces identités valent l'identité neutre, et ni le
nom ni l'adresse factices n'y figurent. Un test d'unité vérifie que l'adresse de la constante finit
par `.invalid`. Cas limites : identité réglée pour le poste entier ; identité réglée dans le clone ;
variables `GIT_AUTHOR_*` déjà posées dans l'environnement ; rejeu de la préparation sur un dépôt
déjà préparé.

**Hors périmètre** : les enregistrements des publications de l'éditrice, que la forge attribue au
titulaire de la clé du dépôt ; réécrire l'historique d'un dépôt déjà livré ; donner l'identité du
client aux enregistrements de livraison.

**Références** : ADR-0034, ADR-0035 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`.

## Critères

- [ ] Quand la préparation est lancée sur un poste où une identité est réglée, pour le poste entier ou pour le clone du dépôt du client, chaque enregistrement posé sur la branche principale porte l'identité neutre de la livraison comme auteur et comme personne qui l'a posé, et ni le nom ni l'adresse réglés sur le poste n'y figurent   (SC-05a)
- [ ] Quand la préparation amorce la branche des images sur un poste où une identité est réglée, l'enregistrement posé sur la branche des images porte l'identité neutre de la livraison   (SC-05b)
