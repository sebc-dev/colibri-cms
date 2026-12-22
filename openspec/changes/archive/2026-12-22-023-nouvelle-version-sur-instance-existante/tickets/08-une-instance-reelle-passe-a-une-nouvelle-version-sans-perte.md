# 08 — Une instance réelle passe à une nouvelle version sans perte

**Bloqué par :** 05, 06, 07
**Vérif :** observé
**Fichiers :** `docs/cahier-de-test.md`, `docs/livraison.md`

## Ce que ça livre

La promesse « une nouvelle version se déploie sur une instance existante, sans code propre à ce
client et sans perte de contenu » (SC-008) ne vaut que constatée sur une instance réelle. Une
instance témoin est en service depuis le 2026-12-08, livrée depuis `v0.1.1`, sur des comptes qui
ne sont pas ceux de l'intégrateur ; tous ses accès y ont été retirés.

Ce ticket **joue l'épreuve** : l'instance témoin passe à la première version étiquetée qui suit,
en suivant la procédure à la lettre.

**Ce que ce ticket livre :**

- Une section du cahier de recette qui décrit l'épreuve, cas par cas.
- **Le relevé d'avant** : les pages publiques (textes, images, emplacements) ; un brouillon laissé
  non publié sur une page, un réglage et un formulaire ; la liste des demandes avec leur suite.
- **Le passage**, en suivant le chapitre « Passer à une nouvelle version » : invitation de
  l'intégrateur sur le dépôt seulement, préparation rejouée sans fichier d'instance, contrôle
  d'instance, envoi.
- **Le constat pendant** : une page publique demandée à intervalles réguliers pendant la mise en
  ligne est toujours servie.
- **Le relevé d'après**, comparé à celui d'avant, puis une publication de l'éditrice.
- **Le retrait** de l'accès de l'intégrateur, constaté depuis une session du client.
- La sortie de l'épreuve, datée, conservée hors du dépôt du produit et du dépôt du client. Aucune
  capture ne montre un écran de clé.
- Les corrections du chapitre de procédure et de la section du cahier que l'épreuve révèle. Un
  défaut du produit révélé par l'épreuve n'est pas corrigé ici : il est signalé.

**Préalables, à réunir avant de commencer.**
- Une **étiquette nouvelle** posée sur la branche principale du produit, après la fusion des
  tickets 01 à 07. La poser est un geste que l'humain demande ; le ticket ne la pose pas seul.
- La présence de l'humain : il détient les comptes témoins, et joue les gestes des sessions du
  client et de l'éditrice.
- L'instance témoin ne porte aucun nom de version : la préparation doit aboutir en disant que la
  version en place n'était pas connue. C'est un constat de l'épreuve.

**Ce que l'épreuve ne prouve pas, et qui se dit dans sa sortie.** La version posée n'apporte
aucune mise à niveau de la base : aucune n'a été écrite depuis `v0.1.1`. Le chemin « mise à niveau,
puis déploiement » a été constaté sur la recette le 2026-11-18 (ADR-0035) ; l'absence de perte
sous mise à niveau est prouvée par le jeu figé (ticket 06) et par le contrôle des mises à niveau
(ticket 05).

**Un point à constater en passant.** L'application de la plateforme inscrit-elle, sur
l'enregistrement envoyé, un état de la construction lisible par un collaborateur du dépôt ? Si
oui, la procédure le dit ; sinon, elle renvoie au journal lu par le client dans sa session.

**Preuve attendue.** Mode `observé`, avec constat humain. Tout ce qui tient aux comptes du client
échappe aux tests automatiques. La recette au navigateur est jouée par l'agent ; les gestes dans
les comptes témoins passent par l'humain. Chaque critère est coché sur preuve capturée et datée ;
un critère non constaté reste non coché et se dit.

**Hors périmètre.** Le passage d'un vrai client. Corriger le code du produit. Le retour à une
version antérieure. La passation à un tiers (SC-014).

**Références.** Le chapitre « Passer à une nouvelle version » de la procédure de livraison, la
section « Livraison » du cahier de recette, ADR-0035, ADR-0037, `docs/vision.md` (SC-008, FR-105,
FR-106), `design.md` (D8, D9) et `security-review.md` du change.

## Critères

- [x] Quand le dépôt du client reçoit l'enregistrement du passage, la commande de mise en ligne s'exécute dans le compte du client, sans geste de personne, et elle aboutit   (SC-08a)
- [x] Quand une page publique est demandée pendant la mise en ligne de la nouvelle version, elle est servie   (SC-08b)
- [x] Quand les pages publiques relevées avant le passage sont demandées après, chacune porte les mêmes textes et les mêmes images aux mêmes emplacements   (SC-08c)
- [x] Quand l'éditrice ouvre, après le passage, une page, un réglage et un formulaire qu'elle avait modifiés sans les publier, elle retrouve chaque brouillon tel qu'elle l'avait laissé   (SC-08d)
- [x] Quand l'éditrice ouvre la liste des demandes après le passage, chaque demande y figure avec la suite qu'elle portait   (SC-08e)
- [x] Quand l'éditrice publie une modification après le passage, la modification est en ligne   (SC-08f)
- [x] Quand le passage est terminé, hors contenu du site et fichier d'instance, le dépôt du client ne porte que les fichiers de la version étiquetée   (SC-08g)
- [x] Quand l'épreuve est terminée, sa sortie, datée, est conservée hors du dépôt du produit et du dépôt du client   (SC-08h)
