## Niveaux

- **Unité** : la logique décidable de la préparation (le fichier de procédure fait partie de
  l'arbre composé) ; l'accord entre la description de l'envoi que porte la procédure et le script
  d'envoi du formulaire.
- **Statique, sur site bâti** : le banc joue la commande de reconstruction sur le site jetable ;
  les tests lisent le dossier produit et le comparent aux pages de la construction ordinaire. C'est le niveau qui porte
  l'essentiel : il juge de vrais fichiers, comme les tests existants du site public.
- **Banc des vrais dépôts** : la préparation est jouée avec git ; le test juge que le dépôt porte
  la procédure, qu'elle est la même d'un client à l'autre, que le contrôle d'instance passe, et que
  la commande de reconstruction aboutit depuis un dépôt préparé.
- **Épreuve** : SC-011, sur l'instance témoin, hors tests automatiques.

## Oracle

- Procédure déposée : présence du fichier à la racine, égalité d'empreinte entre deux dépôts,
  contrôle d'instance « prêt ». Vérifiable avant le code.
- Description de l'envoi : l'adresse visée, les quatre noms envoyés et les réponses reconnues, lus
  dans le script d'envoi, figurent tous dans la source de la procédure. Vérifiable avant le texte.
- Site reconstruit identique : chaque page du dossier produit a le même contenu que la page de la
  construction ordinaire, formulaires compris ; le dossier ne porte ni page de l'administration ni
  programme du Worker. Vérifiable avant le code, sur les fichiers.
- Construction ordinaire inchangée : les tests statiques existants restent verts sans retouche.
- Refus : code de sortie non nul, message qui nomme la cause, aucune page produite.
- Fiches d'images : chaque fiche porte ses champs ; chaque identité a ses octets sur la branche des
  images.
- Équivalence de l'épreuve : relevés comparés du site en ligne et du site reconstruit, sans écart
  admis sur le contenu.

## Cas limites

- Dépôt vide, dépôt déjà préparé, dépôt porté à une version suivante (la procédure est remplacée).
- Page sans formulaire, page avec un formulaire.
- Site sans aucune image ; site dont la branche des images est absente (instance qui n'a jamais
  publié d'image) ; image posée sans octets (refus).

## Doubles

Aucun double nouveau. Le banc emploie de vrais dépôts git et une vraie construction ; les fixtures
du site jetable servent de contenu. Pas de faux de la plateforme : la reconstruction n'en appelle
aucune, et c'est ce que le test doit montrer.

## Zones sans test automatisé

- Le texte de la procédure (elle se suit sans compte, elle dit ce que le site reconstruit ne fait
  pas, elle dit ce que recevoir une demande engage) : mode `observé`, par citation et par rejeu de
  ses commandes. Seule sa description de l'envoi est gardée par un test.
- Ce que lit un visiteur qui envoie un formulaire du site reconstruit, servi sans serveur : constaté
  au navigateur pendant l'épreuve.
- L'épreuve SC-011 : mode `observé` avec constat humain. L'environnement neuf, l'accès au dépôt
  témoin et la comparaison du rendu au navigateur échappent aux tests ; la recette au navigateur est
  jouée par l'agent, l'accès au dépôt passe par l'humain.
- « Sans aucun compte » : le banc tourne sur un poste de développement ; seule l'épreuve en
  environnement neuf le prouve.
