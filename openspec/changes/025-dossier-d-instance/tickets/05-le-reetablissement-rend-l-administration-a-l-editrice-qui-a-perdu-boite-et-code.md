# 05 — Le réétablissement rend l'administration à l'éditrice qui a perdu sa boîte et son code de secours

**Bloqué par :** 01, 02, 03
**Vérif :** tdd
**Fichiers :** `docs/dossier-d-instance/reetablissement.md`, `tests/integration/reetablissement.test.ts`, `tests/unit/dossier-d-instance-parties.test.ts`

## Ce que ça livre

Quand l'éditrice a perdu à la fois sa boîte e-mail et son code de secours, plus rien n'ouvre son
administration : le geste `semer` de l'outil de livraison refuse dès qu'une autre adresse est
autorisée. Ce ticket écrit, dans le modèle de dossier d'instance, la procédure qui lui rend
l'administration depuis le seul compte de la plateforme du client. Elle est la dernière des six
parties du modèle : avec elle, le modèle est complet.

Les gestes, dans l'ordre :

1. Ajouter la nouvelle adresse de l'éditrice comme adresse de destination dans le compte de la
   plateforme du client, et la faire vérifier depuis sa nouvelle boîte.
2. Jouer, dans la console de la base du compte de la plateforme, le bloc de commandes ci-dessous,
   copié tel quel, en ne changeant que l'adresse.
3. Vérifier que la table des adresses autorisées porte une seule ligne.
4. L'éditrice se connecte par sa nouvelle adresse et crée elle-même son nouveau code de secours,
   sur l'écran « Code de secours ».

Le bloc de commandes, tel qu'il est écrit dans la procédure :

```sql
delete from sessions;
delete from codes_connexion;
delete from code_de_secours;
delete from remplacement_adresse;
delete from codes_remplacement;
delete from adresses_autorisees;
insert into adresses_autorisees (adresse) values ('<nouvelle adresse>');
```

Après ce bloc : la nouvelle adresse est la seule autorisée ; l'ancienne n'ouvre plus rien ; toutes
les sessions sont fermées ; l'ancien code de secours est refusé ; un remplacement d'adresse resté en
cours est abandonné.

## Décisions à respecter

- **Les commandes sont gardées d'accord avec la base par un test.** Le test extrait le bloc du vrai
  fichier, y pose une adresse, le joue sur la base locale, puis exerce les vraies routes : la
  demande de code inscrit un code pour la nouvelle adresse et aucun pour l'ancienne ; une session
  ouverte avant reçoit le renvoi vers la connexion ; la route de reprise refuse l'ancien code de
  secours ; l'écran « Code de secours » propose d'en créer un ; il ne reste aucune ligne de
  remplacement ni de code de remplacement. L'envoi d'un code se juge par ce que la base inscrit, pas
  par un message. Aucun double neuf.
- **Le test échoue si une migration ajoute une table d'authentification que le bloc ignore.** Il
  tient la liste des tables d'authentification connues et la compare à celles de la base ; la liste
  se complète à la main.
- Cas limites que le test couvre : une base sans code de secours, sans session et sans remplacement
  en cours (le bloc aboutit quand même) ; un réétablissement vers la même adresse que celle en place
  (l'adresse reste autorisée, sessions et code de secours sont retirés) ; une adresse avec une
  majuscule (le test fixe ce que la connexion accepte, et la procédure s'aligne : elle demande
  l'adresse en minuscules, sans espace).
- **Aucun geste ne lit, n'affiche ni ne transmet un code de secours.** Le code n'est gardé qu'en
  empreinte : le bloc la retire, rien ne permet de retrouver l'ancien code. Le nouveau code est créé
  par l'éditrice, jamais par une autre personne.
- La procédure dit que ce geste exige le compte de la plateforme du client, qui permet déjà de lire
  et d'écrire la base, et que retirer un prestataire de ce compte est le seul moyen de lui fermer ce
  geste. Elle dit que le bloc ferme toutes les sessions, et qu'un bloc interrompu se rejoue en
  entier.
- Aucun terminal, aucun outil à installer, aucune clé créée. Chaque geste ne demande que le compte
  de la plateforme du client et la nouvelle boîte de l'éditrice.
- **Le critère « six parties »** se vérifie par un test qui lit le dossier du modèle : présentation,
  fiche à remplir, redéploiement, publication, reconstruction, réétablissement, chacune avec son
  titre.
- Le modèle ne nomme pas l'intégrateur et ne porte aucune valeur d'identifiant : les deux contrôles
  posés par le ticket 01 lisent aussi cette procédure. L'adresse du bloc reste un emplacement à
  remplir.
- Références : ADR-0032 (code de secours), ADR-0033 (remplacement de l'adresse, adresse de
  destination vérifiée avant tout envoi), ADR-0002, ADR-0014 (tests sur la base locale). L'invariant
  `I20` vise les fichiers de `migrations/`, pas cette procédure.

## Hors périmètre

- Un geste outillé de réétablissement dans l'outil de livraison : prévu après les premiers clients.
- Toute migration de la base, toute route neuve, toute retouche des écrans « Code de secours » et
  « Adresse e-mail ».
- Le réétablissement joué sur l'instance témoin : ticket 06.

## Critères

- [ ] Le modèle de dossier porte la présentation, la fiche à remplir et les procédures de redéploiement, de publication, de reconstruction et de réétablissement   (SC-05a)
- [ ] Chaque geste de la procédure de réétablissement ne demande que le compte de la plateforme du client et la nouvelle boîte de l'éditrice   (SC-05b)
- [ ] Les commandes jouées sur une base dont une autre adresse était autorisée, la nouvelle adresse est la seule adresse autorisée, et une demande de code pour elle aboutit   (SC-05c)
- [ ] Les commandes jouées sur une base dont une autre adresse était autorisée, l'ancienne adresse n'est plus autorisée et aucune session ouverte avant ne reste valable   (SC-05d)
- [ ] Les commandes jouées sur une base qui portait un code de secours, l'ancien code est refusé, et l'écran « Code de secours » propose d'en créer un   (SC-05e)
- [ ] Aucun geste de la procédure de réétablissement ne lit, n'affiche ni ne transmet un code de secours   (SC-05f)
- [ ] Les commandes jouées sur une base où un remplacement d'adresse était en cours, ce remplacement est abandonné et aucun de ses codes ne reste valable   (SC-05g)
