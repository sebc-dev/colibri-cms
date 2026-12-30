# 01 — Ce qui n'a pas été écrit est dit une seule fois

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `src/platform/instance/plateforme-de-livraison.ts`, `src/platform/instance/preparation-du-depot.ts`, `scripts/livraison.mjs`, `tests/unit/plateforme-de-livraison.test.ts`, `tests/unit/preparation-du-depot.test.ts`, `tests/unit/inventaire-de-livraison.test.ts`

## Ce que ça livre

L'outil de livraison est celui de l'intégrateur ; ses gestes lancent des commandes du poste (`git`,
`sh`, la commande de la plateforme). Quand l'une d'elles est introuvable, le geste échoue en la
nommant. Après ce ticket, ce message dit une seule fois ce qui n'a pas été écrit, dans les mots du
geste : la préparation du dépôt le dit du dépôt, l'inventaire le dit de l'inventaire (issue #463,
FR-098).

**État du code.** Constaté sur `main` le 2026-12-30 : le message commun d'une commande introuvable
finit par « Rien n'a été écrit. ». La préparation du dépôt y ajoute « Le dépôt n'a pas été
modifié. », et l'inventaire « L'inventaire n'a pas été écrit. » : la même chose est dite deux fois.
La création de la base et le semis de la première adresse passent par un seul appel et n'ajoutent
rien : pas de doublon chez eux.

**Ce que ce ticket livre :**

- Le message commun d'une commande introuvable ne dit plus que la cause : la commande nommée et
  l'invitation à l'installer. Il perd « Rien n'a été écrit. ».
- Chaque geste ajoute sa propre phrase, une seule : la préparation garde l'état du dépôt, l'inventaire
  garde « L'inventaire n'a pas été écrit. ».
- Les messages de la création de la base et du semis restent identiques au caractère près : la phrase
  « Rien n'a été écrit. » y est ajoutée par l'aide qui lance leurs commandes sur le compte.

**Hors périmètre.** Tout autre texte de refus. Une commande absente à l'intérieur d'un script
(ticket 03). Aucun texte vu par l'éditrice n'est concerné.

## Critères

- [x] Quand la préparation du dépôt, l'inventaire, la création de la base ou le semis échoue parce qu'une commande est introuvable, sans avoir rien écrit, le message nomme la commande introuvable puis dit en une seule phrase ce qui n'a pas été écrit ; la préparation du dépôt le dit du dépôt, et l'inventaire le dit de l'inventaire   (SC-01a)
