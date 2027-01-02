## Why

Un navigateur perd son identifiant d'appareil au bout de quinze minutes. Un code saisi sans lui ne peut
pas être reconnu, quel qu'il soit. L'écran répond pourtant « Ce code n'est pas reconnu. Vérifiez-le et
retapez-le. » : l'éditrice retape, en vain, alors qu'il faut demander un nouveau code. Relevé à la suite de
l'épreuve de passation du change 025 (issue #518, troisième point), et laissé hors du change 030.

Ce change corrige la story « 001 — Connexion de l'éditrice par code » (Epic A, livrée) et sert FR-001
(ouvrir une session à qui a prouvé la maîtrise de l'adresse autorisée), sans rien céder de FR-008 (même
réponse pour toute adresse) ni de FR-120 (la preuve n'ouvre que sur l'appareil qui l'a demandée).

## What Changes

- **Un code saisi sans identifiant d'appareil reçoit son propre refus**, qui dit de demander un nouveau
  code : « Ce code ne peut pas être reconnu sur cet appareil : demandez un nouveau code. »
- **Ce refus est le même pour tout code saisi**, qu'il existe ou non.

Hors périmètre : les autres refus et leurs textes, dont celui d'un code inconnu saisi avec un identifiant ;
la pose de l'identifiant ; le seuil par origine, le plafond et le délai plancher ; les écrans « Adresse
e-mail » et du code de secours.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `connexion-par-code` : le refus d'un code saisi sans identifiant d'appareil dit de demander un nouveau
  code, au lieu d'inviter à retaper.

## Impact

- **Code** : `src/admin/textes.ts` (la table des refus de connexion) et `src/pages/admin/connexion.astro`.
- **Tests** : un fichier neuf sous `tests/integration/` ; aucun test existant retouché.
- **Documents** : `docs/cahier-de-test.md`, le cas CT-3.16.
- **Base, dépendances, configuration** : aucun changement.
- **Éditrice** : elle lit le geste qui la débloque.
