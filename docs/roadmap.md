# ColibriCMS — Feuille de route

Les epics et leurs stories. **Une story = un change OpenSpec** : l'unité qui se propose, se
décompose en tickets, s'implémente et s'archive. Les epics, leurs résultats-clés et le rattachement
`FR`/`SC` sont dérivés de [`docs/vision.md`](./vision.md) (§ Découpage — epics) ; on ne les recopie
pas, on y renvoie.

> **Ce document ordonne, il ne mesure pas.** L'avancement réel — quels changes existent, quels
> tickets sont faits — se lit par `/scd-spec-dev:status`, jamais ici. Les cases ci-dessous marquent
> ce qui est **livré** (feature portée à son terme et fusionnée), pas l'état instantané d'un run.

Une story cochée a été livrée sous le système précédent (`scd-sdd`, dossiers `specs/NNN-*/`) ; les
stories à venir deviennent des changes OpenSpec sous `scd-spec-dev`. Deux identifiants ne sont
rattachés à aucune story, à dessein : **FR-117** (aucun terme de développeur dans l'interface)
s'impose à toutes, et **SC-002** (le site en production) est le critère-somme du produit entier.

---

## Epic A — Entrer et éditer · Now

Le cœur du produit : l'éditrice entre, remplit ses pages, gère ses images, règle ses formulaires,
prévisualise et publie. Résultats-clés : elle édite et publie seule, sans vocabulaire technique ;
aucune fausse manœuvre ne casse la mise en page ni ne laisse un trou dans une page publiée.

- [x] **001 — Connexion de l'éditrice par code** · *livrée* (FR-001→006, FR-008, FR-118,
      FR-120→122 · SC-006, SC-021)
- [x] **002 — Socle d'îlots d'administration shadcn-svelte** · *livrée* (aucun FR propre — substrat
      des features d'édition · SEC-1, ARCH-2, UX-1)
- [x] **003 — Remplir et corriger les emplacements d'une page** · *livrée* (FR-015→026 · SC-003,
      SC-015)
- [x] **004 — Bibliothèque de médias** · *livrée* (FR-027→040 · SC-010, SC-018)
- [x] **005 — Mise en page de l'administration** · *livrée* (aucun FR propre — substrat des
      features d'édition, sous FR-117 · SC-003, SC-015, UX-1, UX-2)
- [x] **006 — Nom des emplacements** · *livrée* (FR-015→026, FR-032, FR-035, FR-117 · SC-003,
      SC-015)
- [x] **008 — Réglages transverses** · *livrée* (FR-041→044 · SC-017)
- [x] **010 — Réglage des formulaires de devis** · *livrée* (FR-045→051 · SC-007)
- [x] **011 — Aperçu et publication** · *livrée* (FR-080→091 · SC-004, SC-016) — a tranché, par
      `docs/adr/0026-brouillon-d-un-champ-a-choix-porte-toute-sa-liste.md`, ce que la
      publication dépose pour un champ dont les options de départ ont changé sous un brouillon

## Epic B — Convertir le visiteur · Next

Le site vitrine devient un outil qui rapporte : pages rapides, devis chiffré, demandes reçues et
pilotées. Le site public reste statique — un seul traitement serveur, l'envoi d'une demande.

- [x] **012 — Composer et envoyer une demande de devis** · *livrée* (FR-007, FR-052→062 · SC-007) —
      porte FR-007, le seuil par origine que 001 a déclaré hors-périmètre et lui délègue ; a tiré en
      avant FR-063 et FR-064 (l'acheminement par e-mail et son contenu)
- [x] **013 — Réception et suivi des demandes** · *livrée* (FR-063→079 · SC-007, SC-019) — FR-063 et
      FR-064 étaient déjà livrées par 012 ; 013 a gardé chaque demande et ouvert son suivi
- [x] **014 — Site public rapide et complet** · *livrée* (FR-095→097 · SC-005) — variantes
      réduites des images, première image prioritaire, Lighthouse mobile ≥ 95 constaté sur des
      photos d'environ 1 Mio

## Epic C — Filets & reprise · Later

Ce qui protège l'éditrice quand quelque chose tourne mal — sans destinataire au premier jour, mais
vital ensuite.

- [x] **015 — Restauration : retour à la dernière version publiée** · *livrée* (FR-092→094 ·
      SC-009) — une page, un réglage ou un formulaire revient à sa version publiée, refusé pendant
      une publication ; un identifiant d'option donné ne revient jamais
- [x] **016 — Moyen de reprise** · *livrée* (FR-009→012 · SC-020) — un code de secours sur papier,
      présenté sans message, à usage unique et renouvelé à l'emploi ; le créer, le remplacer ou
      l'employer ferme les autres sessions ; il compte dans le seuil de connexion par origine
- [x] **017 et 018 — Remplacement de l'adresse autorisée** · *livrée* (FR-013, FR-014) — la
      nouvelle adresse est confirmée chez Cloudflare, puis par un code recopié dans la session
      demandeuse ; le code ne part qu'une minute après la confirmation et n'est annoncé qu'une fois
      parti ; l'ancienne adresse est prévenue, les autres sessions sont fermées

## Epic D — Flotte & réversibilité · Later

Ce qui rend la promesse commerciale vraie et exécutable : déployer, maintenir, et partir sans rien
perdre. *Later* dans l'ordre de construction, pas dans l'échéance — rien n'entre en production
(SC-002) sans instance déployée au nom du client, et la reconstruction s'éprouve « à la livraison »
(SC-011).

- [x] **020 — Déployer une instance au nom du client** · *livrée* (FR-098→104 · SC-001, SC-012,
      SC-013) — un fichier d'instance, un outil de livraison en cinq gestes et une procédure qui
      place chaque geste dans sa session ; l'instance sert, ouvre l'administration et publie après
      le retrait de tous les accès de l'intégrateur
- [x] **023 — Déployer une nouvelle version sur une instance existante** · *livrée* (FR-105, FR-106 ·
      SC-008) — la préparation rejouée pose la version sans fichier propre au client, refuse un retour
      en arrière et un clone en retard ; les mises à niveau de la base ne font qu'ajouter (ADR-0037) ;
      l'instance témoin est passée de `v0.1.1` à `v0.2.0` sans perte, accès de l'intégrateur rouvert
      sur le seul dépôt puis retiré
- [x] Reconstruire le site sans le CMS (FR-107→109 · SC-011)
- [x] Dossier d'instance (FR-110→116, FR-119 · SC-014) — épreuve de passation jouée le 2027-01-01
      sur le serveur de recette, par l'intégrateur et sur ses comptes (cahier de recette, § 56)
