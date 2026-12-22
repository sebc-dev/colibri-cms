# Cadrage du change 024 — reconstruire le site sans le CMS

Portée : 024-reconstruire-le-site-sans-le-cms
Ouvert le 2026-12-22 · branche `change/024-reconstruire-le-site-sans-le-cms` · HEAD `65b6cbc`

## Objectif
Amener le cadrage du change 024 jusqu'à ses tickets : le faire relire, le fusionner dans `main`,
puis le découper.

## Contexte à charger
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/proposal.md` — ce qui change et pourquoi (64 l.)
à lire      `openspec/changes/024-reconstruire-le-site-sans-le-cms/design.md` — les sept décisions, dont les trois arbitrages (139 l.)
à extraire  `docs/livraison.md` › « Passer à une nouvelle version » — le passage que l'instance témoin devra refaire avant l'épreuve
à situer    `openspec/changes/024-reconstruire-le-site-sans-le-cms/specs/reconstruction-du-site/spec.md` — les scénarios, à relire au découpage seulement
à situer    `~/projets/colibri-temoin/passage-v0.2.0/` — outils de relevé de l'épreuve précédente, réutilisables

## Acquis
- J'ai commité le cadrage pour ne pas le perdre, à la demande de l'humain : ce commit ne valait pas
  validation, et je ne l'ai pas poussé.
- L'humain a arbitré deux fois le sort du formulaire ; j'ai repris les cinq documents après le second
  arbitrage, et je n'ai pas eu son retour de relecture sur cette seconde version.
- J'avais choisi seul le nom `RECONSTRUIRE.md` et la commande `npm run reconstruire` : ils restaient
  à valider par l'humain.
- L'humain a arbitré un quatrième point (design D8) : la procédure décrit ce que le formulaire
  envoie et la réponse qu'il attend, sans fournir de quoi recevoir une demande.

## Prochaine étape
Demander à l'humain son retour de relecture ; s'il valide, pousser la branche, ouvrir la PR vers
`main`, la fusionner une fois ses contrôles passés, puis lancer
`/scd-spec-dev:tickets 024-reconstruire-le-site-sans-le-cms`.

## Écarté
- Remplacer le formulaire par les coordonnées du site — écarté par l'humain après une première
  rédaction : cela demandait un mode de construction de plus et un ADR.
- Jouer l'épreuve sur le dépôt de recette — preuve trop faible, ce sont les comptes de l'intégrateur.
- Poser la procédure comme un fichier ordinaire du produit — elle aurait figuré à la racine du produit.
- Lancer le workflow du ticket pour une épreuve sur instance réelle — il ne sait pas attendre les
  gestes de l'humain ; l'épreuve du 023 s'était jouée en session, puis review à part.
