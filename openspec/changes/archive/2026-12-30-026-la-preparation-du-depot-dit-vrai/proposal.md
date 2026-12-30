## Why

La préparation du dépôt du client (geste `depot` de l'outil de livraison) promet, à chaque refus, que
« le dépôt n'a pas été modifié ». Une lecture du code de `main` (`42907b3`) le 2026-12-29, à la suite
d'une analyse statique, a relevé trois arrêts où ce que l'outil dit n'est pas ce qui s'est passé : un
arrêt survenu après le début de l'écriture laisse le dépôt à moitié réécrit sans le dire, et deux
lectures échouées sont rapportées sous une autre cause. La personne qui livre agit alors sur une
fausse information, dans le dépôt d'un client. La même lecture a constaté que la suite des étapes
tient dans une seule fonction de 230 lignes, logée dans l'outil, hors de l'analyse à types du projet,
et qu'aucun test ne la joue avec des réponses fabriquées : ces trois arrêts ne sont prouvés par rien.

Ce change sert l'Epic D, stories « 020 — Déployer une instance au nom du client » et « 023 — Déployer
une nouvelle version sur une instance existante » (toutes deux livrées, corrigées ici), et les
exigences FR-098, FR-105 et FR-106 : la préparation est le geste qui écrit dans le dépôt du client,
à la livraison comme à chaque nouvelle version.

## What Changes

- **Un arrêt survenu après le début de l'écriture remet le dépôt dans son état d'avant, et le dit.**
  Aujourd'hui, l'écriture vide le dépôt puis y recopie les fichiers préparés ; si l'enregistrement
  qui suit échoue, le dépôt reste dans cet état intermédiaire et le message (« git add a échoué »,
  « git commit a échoué ») n'en dit rien. La préparation remet désormais le dépôt tel qu'il était
  avant l'écriture et le dit. Si cette remise en état échoue elle aussi, elle dit que le dépôt est
  resté modifié et donne la commande qui le remet.
- **Tout arrêt de la préparation dit l'état où il laisse le dépôt.** C'est déjà vrai des refus
  d'avant l'écriture et d'un des deux arrêts de la branche des images ; ça le devient de tous. Un
  arrêt sur la branche des images, une fois l'enregistrement principal posé, dit que cet
  enregistrement est fait et que rejouer la même commande amorcera la branche. La copie des images
  vers leur branche, qu'aucune protection n'entoure aujourd'hui, est un de ces arrêts.
- **Une lecture échouée est rapportée sous sa vraie cause.** Quand la liste des images de la source
  ne peut pas être lue, l'outil annonce aujourd'hui « Images de départ introuvables » ; quand l'état
  du dépôt ne peut pas être lu, il annonce des « modifications non enregistrées » suivies d'une
  liste vide. Chacune de ces deux lectures échouées devient un refus qui la nomme. De même, une
  commande absente du poste est aujourd'hui rapportée comme « version introuvable » : elle est
  désormais dite introuvable, par son nom.
- **La suite des étapes de la préparation quitte l'outil pour le code typé du produit.** Elle est
  découpée en étapes nommées et reçoit en paramètre ce qui touche au poste (commandes, fichiers).
  L'outil ne garde que ces accès réels. Ce que la préparation fait quand tout va bien ne change pas.
- **Les arrêts de la préparation sont prouvés.** Chaque arrêt ci-dessus reçoit un test joué avec des
  réponses fabriquées, et la remise en état est prouvée sur un vrai dépôt par le banc.

Aucun changement cassant : l'appel du geste, ses options et les messages des refus existants ne
changent pas.

Hors périmètre : les autres gestes de l'outil (`controler`, `base`, `semer`, `inventaire`) et le
point d'entrée en ligne de commande ; les autres scripts du produit ; les alertes de l'analyse
statique jugées fausses à la lecture (comparaisons à une valeur absente, nom pris pour un objet) ;
les fichiers ignorés par git dans le clone du client, que l'écriture retire déjà aujourd'hui.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `livraison-d-instance` : la préparation du dépôt du client dit, à chaque arrêt, l'état où elle
  laisse le dépôt ; un arrêt survenu après le début de l'écriture remet le dépôt dans son état
  d'avant ; une lecture échouée du dépôt ou de la source des images est rapportée sous sa cause.

## Impact

- **Code** : `scripts/livraison.mjs` (geste `depot` réduit aux accès réels), un nouveau module sous
  `src/platform/instance/` pour la suite des étapes, `src/platform/instance/depot-du-client.ts`
  (logique décidable existante, complétée).
- **Tests** : un nouveau fichier de tests unitaires pour la suite des étapes ;
  `tests/static/depot-du-client-statique.test.ts` et le banc `scripts/batir-site-jetable.mjs` pour
  la remise en état sur un vrai dépôt. Aucune assertion existante n'est retirée.
- **Documents** : `docs/livraison.md`, là où il décrit ce que fait la préparation quand elle
  s'arrête.
- **Ligne de commande de l'intégrateur** : inchangée.
- **Instance en service, éditrice** : aucun effet. Aucun texte vu par l'éditrice n'est touché :
  l'outil est celui de l'intégrateur.
- **Dépendances** : aucune nouvelle.
