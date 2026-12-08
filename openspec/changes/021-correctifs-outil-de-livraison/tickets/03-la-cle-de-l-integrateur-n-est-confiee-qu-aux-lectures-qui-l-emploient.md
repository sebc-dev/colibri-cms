# 03 — La clé d'accès de l'intégrateur n'est confiée qu'aux lectures de l'inventaire qui l'emploient

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `tests/unit/inventaire-de-livraison.test.ts`, `tests/static/inventaire-statique.test.ts`, `docs/livraison.md`

## Ce que ça livre

Pour l'inventaire de livraison, l'intégrateur fournit une clé d'accès à la plateforme, lue dans la
variable `CLOUDFLARE_API_TOKEN`. Après ce ticket, cette clé ne sert plus qu'à la lecture que sa
connexion ne permet pas, celle des membres du compte. Elle n'est plus transmise aux autres commandes
et n'apparaît plus dans aucune ligne de commande.

**État du code.** L'accès réel aux commandes transmet l'environnement du poste entier à chaque
commande. `wrangler` reçoit donc la clé et s'en sert à la place de sa connexion : la clé doit porter
trois permissions en lecture (« Account Settings », « Workers Scripts », « D1 »). `gh` et `git` la
reçoivent aussi, sans usage. La lecture des membres lance `curl` par un shell qui développe la clé
dans la ligne de commande : sa valeur est lisible dans la liste des processus du poste le temps de
l'appel.

**Ce que ce ticket livre** :

- La surcharge d'environnement d'une commande gagne une convention : une variable donnée avec la
  valeur `undefined` est **retirée** de l'environnement transmis.
- L'inventaire lance ses lectures par `wrangler` (secrets posés, bases) et par `gh`
  (collaborateurs) sans la clé. `wrangler` emploie alors sa connexion, celle que la procédure fait
  déjà rejouer après l'invitation.
- Un accès neuf de l'enveloppe, `interroger(chemin)`, lit la clé dans l'environnement et interroge
  la plateforme depuis le processus de l'outil (`fetch`). Il rend le même genre de résultat qu'une
  commande : issue, corps. La lecture des membres du compte passe par lui. `curl` n'est plus une
  commande dont l'inventaire a besoin.
- Aucune valeur de clé ne figure dans les arguments d'une commande lancée par l'outil.
- Une clé absente de l'environnement fait échouer l'inventaire en le disant, avant toute lecture,
  sans rien écrire.
- `docs/livraison.md` (geste 6) : la clé de l'intégrateur ne porte plus la permission « D1 » ; il
  reste « Account Settings » en lecture. La phrase « `wrangler` s'en sert alors pour toutes ses
  lectures » disparaît.

**Tests.** Unité, les accès doublés. Une clé factice de valeur connue est posée dans
l'environnement. Oracle : pour chaque commande lancée, son environnement et ses arguments. Le test
vérifie, appel par appel, que seule la lecture des membres emploie la clé, et qu'aucun argument
d'aucune commande ne porte sa valeur ni un fragment. Le test statique des gestes vérifie que
l'outil ne lance plus `curl`. Cas limites : clé absente ; clé posée et lecture des membres qui
échoue (aucun inventaire, le message ne recopie pas la clé).

**Hors périmètre** : la lecture de l'horaire du déclencheur (ticket suivant, qui réemploie
`interroger`) ; les gestes `base` et `semer`, qui ne demandent aucune clé ; la preuve sur un compte
réel qu'une clé réduite suffit (dernier ticket du change).

**Références** : ADR-0005, ADR-0035 (`docs/adr/`), `docs/security.md`, `docs/livraison.md`.

## Critères

- [ ] Quand l'inventaire est lancé alors que la personne qui livre a fourni sa clé d'accès, les lectures faites par la commande de la plateforme partent sans cette clé, et seules les lectures de la plateforme qui l'emploient la reçoivent   (SC-03a)
