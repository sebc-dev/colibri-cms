## Why

Le geste `inventaire` de l'outil de livraison écrit un fichier daté, `inventaire-<date>.md`, que la
personne qui livre complète ensuite à la main : qui garde quel accès, ce qui est retiré, ce qui reste
à faire. Relancer le geste le même jour, vers le même emplacement, remplace ce fichier sans prévenir,
colonnes déjà remplies comprises. Le constat a été fait le 2026-12-30, pendant le tour des refus de
l'outil (PR #505) : le comportement est antérieur, et rien dans la spec ne le demande.

Ce change sert l'Epic D, story « 020 — Déployer une instance au nom du client » (livrée, corrigée
ici), et le critère SC-013 : l'inventaire est la pièce que l'intégrateur et le client relisent
ensemble avant le retrait des accès.

## What Changes

- **Un inventaire existant n'est jamais remplacé.** Quand l'emplacement désigné porte déjà le fichier
  daté du jour, le geste s'arrête en le nommant, avant toute lecture de la plateforme, et dit de le
  renommer ou de le retirer avant de relancer.
- **La garde vaut aussi au moment d'écrire.** Si le fichier apparaît entre le contrôle et l'écriture,
  il n'est pas remplacé non plus.
- **BREAKING pour un usage :** relancer `inventaire` le même jour pour refaire le fichier demande
  désormais de retirer ou de renommer l'ancien.

Hors périmètre : une option pour forcer le remplacement ; un nom de fichier plus fin que le jour ;
les autres gestes.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `livraison-d-instance` : le geste `inventaire` refuse d'écrire quand le fichier daté existe déjà à
  l'emplacement désigné.

## Impact

- **Code** : `scripts/livraison.mjs` (contrôle d'avant les lectures, mise en place du fichier),
  `src/platform/instance/inventaire.ts` (le refus et son message).
- **Tests** : `tests/unit/inventaire-*.test.ts`, `tests/static/controle-d-instance-au-poste.test.ts`
  et le banc `scripts/batir-site-jetable.mjs`. Les tests qui figent aujourd'hui le remplacement d'un
  inventaire existant sont à retoucher : c'est le comportement que ce change retire.
- **Documents** : `docs/livraison.md`, étape de l'inventaire et point sur ses refus.
- **Instance en service, éditrice** : aucun effet. Aucun texte vu par l'éditrice n'est touché : l'outil
  est celui de l'intégrateur.
- **Dépendances** : aucune nouvelle.
