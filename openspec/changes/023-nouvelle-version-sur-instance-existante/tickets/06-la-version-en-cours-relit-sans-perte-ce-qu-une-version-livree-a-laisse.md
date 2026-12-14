# 06 — La version en cours relit sans perte ce qu'une version livrée a laissé

**Bloqué par :** —
**Vérif :** test
**Fichiers :** `tests/fixtures/versions/v0.1.1/niveau.json`, `tests/fixtures/versions/v0.1.1/base.sql`, `tests/fixtures/versions/v0.1.1/content/`, `tests/integration/jeu-fige-des-versions.test.ts`

## Ce que ça livre

Le déploiement d'une nouvelle version ne doit entraîner aucune perte du contenu publié ni des
brouillons (FR-106, SC-008). Rien ne le prouve aujourd'hui : aucun test ne part de ce qu'une
version livrée à un client a laissé derrière elle. Une instance témoin est en service depuis la
version `v0.1.1`, première version livrée.

Après ce ticket, le produit garde un **jeu figé** de ce que `v0.1.1` laissait, et la version en
cours doit le relire sans rien perdre.

**Ce que ce ticket livre :**

- Un jeu figé pour `v0.1.1`, en trois parts :
  - la liste des mises à niveau de la base que cette version portait (les dix-sept premières) ;
  - une base garnie à ce niveau : un brouillon de page, de réglage et de formulaire ; l'état publié
    d'une page, d'un réglage et d'un formulaire ; des images de la bibliothèque avec nom d'origine,
    dimensions et description ; des demandes avec et sans suite, dont une retirée ; l'adresse
    autorisée ; un code de secours, sous sa forme hachée ; un champ à choix portant toute sa liste ;
  - un contenu de dépôt tel que la publication de cette version l'écrivait.
- Un test qui monte la base au niveau de la version, y joue le jeu, applique les mises à niveau
  qui suivent, puis relit **par les modules du produit** — ceux que le code des routes emploie — et
  compare à des valeurs attendues écrites dans le test, jamais relues depuis le jeu.
- Le même test relit le contenu de dépôt par les lecteurs du produit.
- Un cas rejoue les mises à niveau une seconde fois et relit le jeu à l'identique.
- Un cas vérifie que chaque table de la base qui porte du contenu est garnie par le jeu : une
  table ajoutée plus tard et oubliée du jeu fait échouer le test, au lieu de passer en silence.

**État du code.** Aucune mise à niveau ne suit la dix-septième : le test prouve d'abord que le jeu
se relit, et il devient mordant à la première mise à niveau ajoutée. Les tests appliquent une mise
à niveau en important son fichier en texte, puis en l'exécutant sur la base de test ; aucune n'est
jouée d'office. Les tables persistent d'un cas à l'autre au sein d'un fichier : le nettoyage se
fait après chaque cas.

**Pourquoi `test` et non `tdd`.** Aucun code de production n'est écrit : le ticket prouve un
comportement qui existe. Chaque assertion est prouvée par une panne volontaire, restaurée ensuite :
une mise à niveau d'essai fautive (un retrait de colonne, un effacement, un remplissage qui écrase)
ajoutée le temps de l'essai doit faire rougir le cas concerné. Si le jeu révèle que la version en
cours ne relit pas ce que `v0.1.1` écrivait, c'est un défaut du produit : le ticket s'arrête et le
dit.

**Décisions à respecter.**
- Un jeu figé ne se modifie plus après sa création ; chaque version livrée à un client en ajoute
  un (ADR-0037).
- Données factices seulement : adresses en `.invalid`, noms inventés, code de secours d'essai.
  Aucune donnée d'un client ni de l'instance témoin. Les valeurs de la forme d'une clé sont
  composées à l'exécution, pour ne pas déclencher le contrôle des secrets du produit.
- Une demande retirée ne garde aucune donnée du visiteur, avant comme après mise à niveau ; la
  base vérifie toujours ses contraintes (I17, ADR-0030).
- Le brouillon d'un champ à choix porte toute sa liste (ADR-0026).
- Base D1 réelle servie localement, aucun double de la base (ADR-0014). Le schéma se monte depuis
  l'*Arrange* de chaque cas, pas depuis un `beforeAll`.

**Hors périmètre.** Rejouer l'ancienne version du code sur la base mise à niveau. Le contrôle
statique des mises à niveau (05). Un jeu figé pour `v0.1`, qui n'a été livrée à aucun client.
Écrire une mise à niveau.

**Références.** ADR-0037, ADR-0019, ADR-0020, ADR-0022, ADR-0030, ADR-0032, `docs/test.md`,
`design.md` (D7), `test-plan.md` et `security-review.md` (Données) du change.

## Critères

- [ ] Quand une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours, chaque brouillon de page, de réglage et de formulaire est lu par la version en cours avec la valeur qu'il avait   (SC-06a)
- [ ] Quand une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours, l'état publié de chaque page, de chaque réglage et de chaque formulaire est lu avec la valeur qu'il avait   (SC-06b)
- [ ] Quand une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours, chaque image de la bibliothèque est retrouvée avec son nom d'origine, ses dimensions et sa description   (SC-06c)
- [ ] Quand une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours, chaque demande est retrouvée avec sa suite   (SC-06d)
- [ ] Quand une base garnie au niveau d'une version livrée reçoit les mises à niveau de la version en cours, l'adresse autorisée est la même, et le moyen de reprise est toujours accepté   (SC-06e)
- [ ] Quand la version en cours lit le contenu de dépôt qu'une version livrée écrivait, chaque page, chaque réglage et chaque formulaire est lu sans refus, avec la valeur publiée   (SC-06f)
- [ ] Quand les mises à niveau de la version en cours sont rejouées sur une base déjà à son niveau, le jeu est relu à l'identique   (SC-06g)
