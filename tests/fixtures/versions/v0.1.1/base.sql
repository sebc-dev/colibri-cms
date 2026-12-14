-- Jeu figé v0.1.1 : ce que la première version livrée laissait dans la base, au niveau de ses
-- dix-sept mises à niveau (niveau.json). Ne se modifie plus (ADR-0037).
-- Données factices : adresses en .invalid, noms inventés. Les valeurs attendues à la relecture
-- sont écrites dans le test, jamais lues d'ici.
-- Le code de secours d'essai est composé dans le test : les vingt-six premiers signes de
-- l'alphabet Crockford (chiffres 0 à 9, puis lettres A à S sans I, L ni O). Seule son empreinte
-- SHA-256 est gardée ici.

-- L'adresse autorisée.
insert into adresses_autorisees (adresse) values ('proprietaire@exemple.invalid');

-- Le moyen de reprise, sous sa forme hachée.
insert into code_de_secours (id, empreinte, cree_le)
values (1, 'f5f69e3261dbfad2110670e539999eab56d4b1f0ce2e613dca4fd2e1f70faf44', 1796724000000);

-- La bibliothèque. Image 1 : publiée, octets vidés, renommée. Image 2 : publiée, décrite depuis.
-- Image 3 : jamais publiée. Les octets sont une image PNG de un pixel.
insert into medias (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le, nom_affichage, description, publiee_le, description_publiee, empreinte_depot)
values ('86eba6d4-6333-42b2-bd32-cedb8144e34e', 'facade-atelier.png', 'png', 1600, 900, 70, x'', 1796724000000,
  'Façade de l''atelier', 'La façade de l''atelier un matin d''hiver', 1796724600000,
  'La façade de l''atelier un matin d''hiver', '86f7e437faa5a7fce15d1ddcb9eaeaea377667b8');
insert into medias (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le, nom_affichage, description, publiee_le, description_publiee, empreinte_depot)
values ('116e6cb4-e6c3-43fd-a70c-4dee6d4c3191', 'tarte-aux-fraises.png', 'png', 1200, 800, 70,
  x'89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c49444154789c63385111050003a6019bada0af0f0000000049454e44ae426082',
  1796724100000, null, 'Tarte aux fraises décorée de pétales', 1796724600000,
  'Tarte aux fraises décorée', 'e9d71f5ee7c92d6dc9e92ffdad17b8bd49418f98');
insert into medias (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le, nom_affichage, description)
values ('e2a065a1-59f5-4e0e-95c6-70a77ae689cc', 'mariage-trois-etages.png', 'png', 800, 600, 70,
  x'89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c49444154789c63385111050003a6019bada0af0f0000000049454e44ae426082',
  1796810000000, 'Gâteau de mariage', 'Pièce montée à trois étages');

-- Une image effacée par une publication.
insert into medias_effacees (id, effacee_le) values ('ff5fb9c0-b3ce-4b34-81ea-4960ecad6a32', 1796724600000);

-- L'état publié : page d'accueil, page des tarifs, réglages, formulaire.
insert into publies_emplacements (page_slug, id_emplacement, nature, contenu, publie_le) values
  ('accueil', 'presentation', 'texte-riche', '{"nature":"texte-riche","markdown":"Bienvenue à l''atelier **Les Tilleuls** : des gâteaux faits maison, sur commande."}', 1796724600000),
  ('accueil', 'video-presentation', 'lien-video', '{"nature":"lien-video","lien":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}', 1796724600000),
  ('accueil', 'bouton-devis', 'bouton-action', '{"nature":"bouton-action","libelle":"Demander un devis","destination":"/contact"}', 1796724600000),
  ('accueil', 'image-hero', 'image', '{"nature":"image","mediaId":"86eba6d4-6333-42b2-bd32-cedb8144e34e"}', 1796724600000),
  ('accueil', 'galerie-realisations', 'galerie', '{"nature":"galerie","mediaIds":["116e6cb4-e6c3-43fd-a70c-4dee6d4c3191","86eba6d4-6333-42b2-bd32-cedb8144e34e"]}', 1796724600000),
  ('tarifs', 'presentation', 'texte-riche', '{"nature":"texte-riche","markdown":"Nos gâteaux sont proposés à partir de **18 euros**."}', 1796724600000);

insert into publies_reglages (reglage, contenu, publie_le) values
  ('coordonnees', '{"telephone":"01 98 76 54 32","courriel":"atelier@exemple.invalid","adresse":"3 rue des Tilleuls, 75000 Paris"}', 1796724600000),
  ('reseaux', '[{"nom":"Instagram","lien":"https://www.instagram.com/atelier-des-tilleuls"}]', 1796724600000),
  ('mention', '"Les informations saisies servent uniquement à répondre à votre demande."', 1796724600000);

insert into publies_formulaires (formulaire, contenu, publie_le) values
  ('devis-gateau', '{"champs":{"parfum":[{"id":"o1","libelle":"Vanille","prix":850},{"id":"o2","libelle":"Chocolat","prix":950},{"id":"o3","libelle":"Fraise","prix":1000}]},"derniersNumeros":{"parfum":3}}', 1796724600000);

-- Les brouillons : plus récents que l'état publié, jamais publiés.
insert into brouillons_emplacements (page_slug, id_emplacement, nature, contenu, maj_le) values
  ('accueil', 'presentation', 'texte-riche', '{"nature":"texte-riche","markdown":"Bienvenue à l''atelier **Les Tilleuls** : gâteaux de fête, entremets et pièces montées."}', 1796810000000),
  ('accueil', 'bouton-devis', 'bouton-action', '{"nature":"bouton-action","libelle":"Commander un gâteau","destination":"/contact"}', 1796810100000),
  ('accueil', 'galerie-realisations', 'galerie', '{"nature":"galerie","mediaIds":["e2a065a1-59f5-4e0e-95c6-70a77ae689cc","116e6cb4-e6c3-43fd-a70c-4dee6d4c3191","86eba6d4-6333-42b2-bd32-cedb8144e34e"]}', 1796810200000),
  ('tarifs', 'presentation', 'texte-riche', '{"nature":"texte-riche","markdown":"Nos gâteaux sont proposés à partir de **20 euros**."}', 1796810300000);

insert into brouillons_reglages (reglage, contenu, maj_le) values
  ('coordonnees', '{"telephone":"01 98 76 54 33","courriel":"atelier@exemple.invalid","adresse":"3 rue des Tilleuls, 75000 Paris"}', 1796810400000),
  ('reseaux', '[{"nom":"Instagram","lien":"https://www.instagram.com/atelier-des-tilleuls"},{"nom":"Facebook","lien":"https://www.facebook.com/atelier-des-tilleuls"}]', 1796810500000),
  ('mention', '"Les informations saisies servent uniquement à répondre à votre demande, et ne sont jamais transmises à des tiers."', 1796810600000);

-- Un champ à choix dont le brouillon porte toute la liste : option 2 renommée, option 3 retirée, option 4 ajoutée.
insert into brouillons_formulaires (formulaire, contenu, maj_le) values
  ('devis-gateau', '{"champs":{"parfum":[{"id":"o1","libelle":"Vanille","prix":850},{"id":"o2","libelle":"Chocolat noir","prix":980},{"id":"o4","libelle":"Pistache","prix":1100}]},"derniersNumeros":{"parfum":4}}', 1796810700000);

-- Les numéros d'options retenus après un retour d'un autre formulaire à sa version publiée.
insert into numeros_options (formulaire, champ, dernier) values ('devis-atelier', 'niveau', 5);

-- Les demandes : une par suite, et une retirée qui ne garde que cinq colonnes.
insert into demandes (id, formulaire_id, formulaire_nom, suite, etat, recue_le, page_titre, total, contact, detail, courriel) values
  ('2a4ae709-e69b-40bd-9fbc-d0902fe64190', 'devis-gateau', 'Devis gâteau', 'a-renseigner', 'presente', 1796810800000, 'Accueil', 2650, 'Camille Exemple, camille@exemple.invalid', 'Parfum : Vanille / Nombre de parts : 10 parts', 'non-parti'),
  ('63e58140-68e2-4ad3-bc2f-1824e55790c6', 'devis-gateau', 'Devis gâteau', 'devis-envoye', 'presente', 1796811000000, 'Accueil', 3850, 'Dominique Essai, dominique@exemple.invalid', 'Parfum : Chocolat / Nombre de parts : 20 parts', 'parti'),
  ('d22d9f47-2a0d-4b04-80b5-48742f4b6dc0', 'devis-atelier', 'Devis atelier', 'commande', 'presente', 1796811200000, 'Contact', null, 'Claude Inventé, claude@exemple.invalid', 'Atelier pour six personnes', 'parti'),
  ('0c1d2e3f-4a5b-4c6d-8e7f-90a1b2c3d4e5', 'devis-gateau', 'Devis gâteau', 'sans-suite', 'presente', 1796811400000, 'Accueil', 1800, 'Alex Fictif, alex@exemple.invalid', 'Parfum : Fraise / Nombre de parts : 6 parts', 'parti');
insert into demandes (id, formulaire_id, formulaire_nom, suite, etat) values
  ('7a8b9c0d-1e2f-4a3b-9c4d-5e6f7a8b9c0d', 'devis-gateau', 'Devis gâteau', 'commande', 'retiree');
