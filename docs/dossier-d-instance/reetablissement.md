# Réétablir l'accès à l'administration

Cette procédure s'adresse à la personne qui doit rendre son administration à l'éditrice quand elle a perdu à
la fois la boîte de l'adresse autorisée et son code de secours : l'éditrice, ou un technicien qu'elle mandate.
Si l'une des deux reste disponible, ne pas la suivre : la boîte ou le code de secours suffit à ouvrir
l'administration.

Elle ne demande que deux choses : le compte de la plateforme du client et la nouvelle boîte de l'éditrice.
Aucun logiciel à installer, aucune clé à créer, aucune personne extérieure au client.

## Ce qu'il faut savoir avant de commencer

- Ce geste exige le compte de la plateforme du client. Qui a accès à ce compte peut déjà lire et écrire la
  base du site, donc jouer cette procédure. Retirer un prestataire de ce compte est le seul moyen de lui
  fermer ce geste.
- Le bloc de commandes ferme toutes les sessions : toute personne connectée à l'administration doit se
  reconnecter.
- Il abandonne aussi un changement d'adresse resté en cours, et retire l'ancien code de secours. Ce code ne se
  retrouve pas : il se remplace.
- Si le bloc s'interrompt ou affiche une erreur, le rejouer en entier.

Les pages du site, les images, les brouillons et la liste des demandes restent en place.

## Les gestes

1. Dans le compte de la plateforme du client, ouvrir le réglage des e-mails du nom de domaine (Email Routing),
   ajouter la nouvelle adresse de l'éditrice comme adresse de destination. Si la liste des adresses de destination la
   marque déjà comme vérifiée (« Verified »), aucun lien n'est à attendre : passer au geste 2. Sinon, ouvrir la
   nouvelle boîte, indésirables compris, et suivre le lien de vérification reçu. Attendre que l'adresse soit
   marquée comme vérifiée avant de continuer.

2. Dans le compte de la plateforme du client, ouvrir la base du site (Storage & Databases, D1, base
   `colibri`), puis sa console. Exécuter d'abord la commande ci-dessous et noter l'adresse qu'elle rend : le bloc
   l'efface, et elle servirait à un retour.

   ```sql
   select adresse from adresses_autorisees;
   ```

   Copier ensuite le bloc ci-dessous tel quel, remplacer seulement `<nouvelle adresse>` par la nouvelle
   adresse, écrite en minuscules et sans espace, en gardant les apostrophes autour, puis l'exécuter en entier.

   ```sql
   delete from sessions;
   delete from codes_connexion;
   delete from code_de_secours;
   delete from remplacement_adresse;
   delete from codes_remplacement;
   delete from adresses_autorisees;
   insert into adresses_autorisees (adresse) values ('<nouvelle adresse>');
   ```

3. Dans la même console, exécuter la commande ci-dessous. La réponse doit porter une seule ligne : la nouvelle
   adresse. Sinon, rejouer en entier le bloc du geste 2.

   ```sql
   select adresse from adresses_autorisees;
   ```

4. L'éditrice se connecte à l'administration par sa nouvelle adresse, avec le code reçu dans sa nouvelle
   boîte, comme le décrit « [Publier](publication.md) ». Si le code n'arrive pas, voir plus bas. Sur l'écran
   « Code de secours », l'éditrice crée elle-même son nouveau code de secours et le range où elle l'entend.
   Personne d'autre ne le crée, ne le voit ni ne le transmet.

## Si le code de connexion n'arrive pas

Vérifier, dans cet ordre, puis demander un nouveau code. Cinq codes au plus partent par heure.

- L'adresse saisie. L'écran de connexion répond de la même façon que l'adresse soit la bonne ou non : une faute
  de frappe ne s'y voit pas. La comparer à celle que rend la commande du geste 3.
- La nouvelle boîte, indésirables compris. Le message a pour objet « Votre code de connexion ».
- La liste des adresses de destination : l'adresse y est marquée comme vérifiée. Vérifiée depuis moins d'une
  minute, elle ne reçoit pas encore : patienter.
- Le journal d'activité des e-mails (Email Routing). S'il donne le message comme livré, la plateforme a fait sa
  part : chercher du côté de la boîte.
- Les liaisons du Worker du site : celle de l'envoi des e-mails, `EXPEDITEUR_CODE_CONNEXION`, est présente. Si elle
  manque, relancer la dernière construction (« [Remettre le site en ligne](redeploiement.md) », situation 1).
- Le journal du Worker. La ligne `[connexion] envoi du code échoué` dit que la plateforme a refusé l'envoi :
  reprendre les trois points précédents.

Si rien n'explique l'absence, rejouer les gestes 1 à 4 avec une autre boîte de l'éditrice. L'adresse à
garder pour un retour reste celle notée la première fois.

## Revenir à une adresse déjà vérifiée

Tant que l'éditrice entre dans l'administration, elle change d'adresse elle-même, sur l'écran « Adresse e-mail »
ouvert depuis « Réglages » : cette procédure ne sert pas.

Si elle n'entre plus, rejouer les gestes 2 à 4 avec l'adresse de retour, par exemple celle notée au geste 2. Le
geste 1 se saute si la liste des adresses de destination la marque encore comme vérifiée. Le bloc retire aussi le
code de secours créé entre-temps : l'éditrice en crée un nouveau. Une fois qu'elle est entrée, retirer de la liste
l'adresse qui ne sert plus.

## Après

Mettre à jour la fiche d'instance : la ligne de la boîte de l'adresse autorisée, et la réponse de chaque
compte qui se récupérait par l'ancienne boîte.
