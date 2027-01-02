/**
 * Le texte de chaque geste de reprise après un refus de code — ticket 07
 * (specs/001-connexion-par-code/07-refus-de-code.md).
 *
 * Six causes de refus (`RaisonRefus`, `core/auth/verdict.ts`), plus
 * `sans-appareil`, propre à l'écran de connexion ; trois gestes : retaper,
 * demander un nouveau code, revenir sur l'appareil demandeur. Chaque cause
 * appelle le geste qui la débloque réellement (SPEC.md § Ce que ça livre) —
 * jamais un texte générique qui les confondrait.
 *
 * Aucun terme de développeur n'y paraît (c7) : l'éditrice n'a aucune notion
 * technique (CLAUDE.md, FR-117).
 */
import type { RaisonRefus } from '../core/auth/verdict.ts';
import type { RaisonRefusOption } from '../core/formulaires/options.ts';

/**
 * L'annonce de portée affichée à l'écran de saisie du code (c6) : seul le
 * dernier code demandé depuis l'appareil courant permet d'entrer — bornée à
 * l'appareil, jamais « le dernier message reçu », qui serait faux pour qui a
 * deux appareils en cours (SPEC.md § Ce que ça livre).
 */
export const TEXTE_ANNONCE_PORTEE_CODE =
  "Vous avez déjà reçu un code sur cet appareil ? Seul le dernier code demandé " +
  "depuis cet appareil permet d'entrer ; il reste valable quinze minutes, recopiez-le ci-dessous.";

/**
 * Ce que l'écran de connexion peut refuser : les verdicts du noyau, et
 * `sans-appareil` (change 033) — le navigateur n'a envoyé aucun identifiant
 * d'appareil, le code n'a donc pas été cherché. Son texte n'affirme rien du
 * code : ni qu'il a expiré, ni qu'il est faux.
 */
export type RaisonRefusAffichee = RaisonRefus | 'sans-appareil';

const TEXTES_REFUS: Readonly<Record<RaisonRefusAffichee, string>> = {
  introuvable: "Ce code n'est pas reconnu. Vérifiez-le et retapez-le.",
  brule: 'Trop de tentatives avec ce code : demandez un nouveau code.',
  'deja-utilise': 'Ce code a déjà servi : demandez un nouveau code.',
  annule: "Ce code n'est plus valable : demandez un nouveau code.",
  expire: 'Ce code a expiré : demandez un nouveau code.',
  'mauvais-appareil':
    "Ce code a été demandé depuis un autre appareil : revenez sur l'appareil où vous l'avez demandé pour vous connecter.",
  'sans-appareil': 'Ce code ne peut pas être reconnu sur cet appareil : demandez un nouveau code.',
};

/** Le texte du geste à reprendre pour une raison de refus donnée (ticket 07). */
export function texteDuRefus(raison: RaisonRefusAffichee): string {
  return TEXTES_REFUS[raison];
}

/**
 * Les libellés de l'`Écran : Médias` (ticket 05,
 * openspec/changes/004-bibliotheque-de-medias/tickets/05-ecran-medias.md).
 * Aucun terme de développeur (SC-05d) : ni « brouillon », ni « fichier »,
 * ni rien qui évoque l'implémentation.
 */
export const TEXTE_BOUTON_TELEVERSER = 'Téléverser une image';
export const TEXTE_LIBELLE_RECHERCHE_MEDIAS = 'Rechercher';
export const TEXTE_PLACEHOLDER_RECHERCHE_MEDIAS = 'Rechercher par nom ou description';

/** L'état vide de la bibliothèque elle-même, aucune image nulle part (SC-05b). */
export const TEXTE_BIBLIOTHEQUE_VIDE = "La bibliothèque ne contient encore aucune image.";

/** L'état vide propre à une recherche sans correspondance (SC-05g) — distinct du précédent : la réserve, elle, reste intacte. */
export const TEXTE_RECHERCHE_MEDIAS_SANS_RESULTAT = 'Aucune image ne correspond à cette recherche.';

/**
 * Les motifs de refus d'un téléversement, tels que rendus par la route
 * `src/pages/admin/medias/televerser.ts` (ticket 04) : `'format'` ou
 * `'poids'` (`ResultatIngestionImage`/`persisterMediaBrouillon`,
 * `src/core/medias/ingestion.ts` et `src/platform/medias/magasin.ts`), ou
 * `'forme-invalide'` (corps de requête mal formé, avant même l'analyse de
 * l'image). SC-05e n'exige de distinguer que le format et le poids ;
 * `'forme-invalide'` reste couvert pour rester total sur toute réponse de
 * la route, sans jamais nommer de terme de développeur.
 */
export type MotifRefusTeleversement = 'format' | 'poids' | 'forme-invalide';

const TEXTES_REFUS_TELEVERSEMENT: Readonly<Record<MotifRefusTeleversement, string>> = {
  format: "Cette image n'est pas dans un format accepté (JPEG, PNG ou WebP) : choisissez une autre image.",
  poids: 'Cette image est trop lourde : choisissez une image plus légère.',
  'forme-invalide': "Aucune image n'a été reçue : choisissez une image, puis réessayez.",
};

/** Le message d'échec générique, hors des motifs métier reconnus ci-dessus (réponse inattendue). */
export const TEXTE_ECHEC_TELEVERSEMENT_INATTENDU = 'Le téléversement a échoué. Réessayez dans un instant.';

/**
 * Le texte à afficher pour un téléversement refusé (SC-05e) : dit si c'est
 * le format ou le poids, sans terme de développeur. Un motif absent ou
 * inconnu retombe sur le message générique plutôt que d'afficher `undefined`
 * ou une clé technique.
 */
export function texteDuRefusTeleversement(motif: string | undefined): string {
  if (motif !== undefined && Object.hasOwn(TEXTES_REFUS_TELEVERSEMENT, motif)) {
    return TEXTES_REFUS_TELEVERSEMENT[motif as MotifRefusTeleversement];
  }
  return TEXTE_ECHEC_TELEVERSEMENT_INATTENDU;
}

/**
 * Les libellés de l'`Écran : Fiche d'une image` (ticket 07,
 * openspec/changes/004-bibliotheque-de-medias/tickets/07-fiche-renommer-decrire.md,
 * SC-07c). Aucun terme de développeur : ni « brouillon », ni « base », ni
 * rien qui évoque l'implémentation ou le magasin.
 */
export const TEXTE_LIEN_RETOUR_MEDIAS = 'Médias';
export const TEXTE_LIBELLE_NOM_AFFICHAGE = 'Nom';
export const TEXTE_LIBELLE_DESCRIPTION = 'Description';
export const TEXTE_BOUTON_ENREGISTRER = 'Enregistrer';

/** Le refus d'un renommage (SC-07a) : un nom vide n'est jamais enregistré. */
export const TEXTE_REFUS_NOM_VIDE = 'Le nom ne peut pas être vide.';

/** Un échec inattendu en enregistrant le nom ou la description de la fiche (SC-07a/SC-07b). */
export const TEXTE_ECHEC_ENREGISTREMENT_FICHE = "L'enregistrement a échoué. Réessayez dans un instant.";

/**
 * La marque d'une image que plus aucun emplacement ne référence (ticket 10,
 * openspec/changes/004-bibliotheque-de-medias/tickets/
 * 10-signaler-images-orphelines.md, SC-10a, UX5) — posée sur la vignette de
 * la grille comme sur la fiche. Aucun terme de développeur : ni
 * « orpheline », ni « référence », ni « brouillon » (FR-117) — seule la
 * publication, mot du métier (glossaire), y paraît.
 */
export const TEXTE_MARQUE_IMAGE_VOUEE_EFFACEMENT =
  "Cette image n'est posée dans aucun emplacement : elle sera effacée à la prochaine publication.";

/**
 * Les libellés de la liste des emplacements et de la suppression, sur
 * l'`Écran : Fiche d'une image` (ticket 11, openspec/changes/
 * 004-bibliotheque-de-medias/tickets/11-ou-posee-et-supprimer.md,
 * SC-11a/b/c/f). Aucun terme de développeur : la place d'un emplacement se
 * dit par sa nature en français, jamais son identifiant
 * (`placeEmplacement`, `src/admin/ilots-svelte-5/emplacements-media.ts`).
 */
export const TEXTE_TITRE_POSEE_DANS = 'Posée dans';

/** L'état d'une image posée dans aucun emplacement (SC-11b), sur la fiche comme dans la confirmation de suppression. */
export const TEXTE_POSEE_NULLE_PART = "Cette image n'est posée dans aucun emplacement.";

export const TEXTE_BOUTON_SUPPRIMER_MEDIA = 'Supprimer…';

/** Le titre de la confirmation de suppression (SC-11c), avec le nom d'affichage courant de l'image. */
export function texteConfirmationSuppression(nomAffichage: string): string {
  return `Supprimer « ${nomAffichage} » ?`;
}

/** L'introduction de la liste, dans la confirmation de suppression, quand l'image est posée quelque part (SC-11c). */
export const TEXTE_INTRO_EMPLACEMENTS_CONFIRMATION = 'Elle est posée dans :';

export const TEXTE_BOUTON_ANNULER_SUPPRESSION = 'Annuler';
export const TEXTE_BOUTON_CONFIRMER_SUPPRESSION = 'Supprimer';

/** Un échec inattendu en supprimant l'image (SC-11d/e). */
export const TEXTE_ECHEC_SUPPRESSION = "La suppression a échoué. Réessayez dans un instant.";

/**
 * Les libellés de l'`Écran : Réglages` (ticket 04,
 * openspec/changes/008-reglages-transverses/tickets/04-ecran-des-reglages.md).
 * Aucun terme de développeur (SC-04d, FR-117).
 */
export const TEXTE_TITRE_REGLAGES = 'Réglages';
export const TEXTE_CARTE_COORDONNEES = 'Coordonnées';
export const TEXTE_CARTE_RESEAUX = 'Réseaux sociaux';
export const TEXTE_CARTE_MENTION = "Mention d'information";
export const TEXTE_AIDE_MENTION = 'Ce texte accompagne chaque formulaire de votre site.';
export const TEXTE_COORDONNEES_VIDES = "Aucune coordonnée n'est prévue pour votre site.";
export const TEXTE_RESEAUX_VIDES = "Aucun réseau social n'est prévu pour votre site.";

/** L'intitulé d'un champ sans nom déclaré : le libellé de sa nature, jamais l'identifiant. */
export const LIBELLES_NATURE_COORDONNEE: Readonly<Record<'texte' | 'telephone' | 'email' | 'adresse', string>> = {
  texte: 'Texte',
  telephone: 'Numéro de téléphone',
  email: 'Adresse e-mail',
  adresse: 'Adresse postale',
};

/**
 * Les textes de la carte Coordonnées (ticket 06,
 * openspec/changes/008-reglages-transverses/tickets/06-carte-coordonnees.md).
 * Chaque code de raison d'un refus est traduit ici, jamais affiché brut ;
 * aucun terme de développeur (FR-117).
 */
export const TEXTE_ENREGISTREMENT_EN_COURS = 'Enregistrement…';

export const TEXTES_REFUS_COORDONNEES: Readonly<Record<string, string>> = {
  'texte-trop-long': 'Un texte de 120 signes au plus.',
  'texte-plusieurs-lignes': 'Un texte sur une seule ligne.',
  'telephone-caracteres': 'Un numéro de téléphone, de 6 à 15 chiffres.',
  'telephone-chiffres': 'Un numéro de téléphone, de 6 à 15 chiffres.',
  'email-forme': 'Une adresse e-mail, par exemple nom@exemple.fr.',
  'email-trop-long': 'Une adresse e-mail de 254 signes au plus.',
  'adresse-trop-de-lignes': 'Une adresse de 5 lignes au plus.',
  'adresse-trop-longue': 'Une adresse de 300 signes au plus.',
  'non-declaree': "Ce champ n'existe plus : rechargez l'écran.",
  'forme-invalide': "L'enregistrement a échoué. Réessayez dans un instant.",
};

/** Un refus dont le code est inconnu : jamais le code brut. */
export const TEXTE_REFUS_COORDONNEE_INCONNU = "Cette valeur n'est pas acceptée.";

/**
 * Les textes de la carte Réseaux sociaux (ticket 07,
 * openspec/changes/008-reglages-transverses/tickets/07-composer-les-reseaux-sociaux.md).
 * Chaque code de raison est traduit ici, jamais affiché brut (FR-117).
 */
export const TEXTE_RESEAUX_AUCUN_LIEN = "Aucun lien pour l'instant.";
export const TEXTE_RESEAUX_AJOUTER = 'Ajouter un lien';
export const TEXTE_RESEAUX_LISTE_COMPLETE = 'La liste est complète (12 liens au plus).';
export const TEXTE_RESEAUX_NOM = 'Nom affiché';
export const TEXTE_RESEAUX_ADRESSE = 'Adresse de la page';
export const TEXTE_RESEAUX_RETIRER = 'Retirer';
export const TEXTE_RESEAUX_MONTER = 'Monter';
export const TEXTE_RESEAUX_DESCENDRE = 'Descendre';

export const TEXTES_REFUS_RESEAUX: Readonly<Record<string, string>> = {
  'nom-vide': 'Un nom, de 40 caractères au plus.',
  'nom-trop-long': 'Un nom de 40 caractères au plus.',
  'nom-plusieurs-lignes': 'Un nom sur une seule ligne.',
  'adresse-forme': 'Une adresse qui commence par https://',
  'adresse-pas-https': 'Une adresse qui commence par https://',
  'adresse-trop-longue': 'Une adresse de 2048 caractères au plus.',
  'trop-de-liens': 'La liste est complète (12 liens au plus).',
  'forme-invalide': "L'enregistrement a échoué. Réessayez dans un instant.",
};

export const TEXTE_REFUS_RESEAU_INCONNU = "Cette valeur n'est pas acceptée.";

/** L'écran « Formulaires » : titre et état vide (aucun geste de création, FR-117). */
export const TEXTE_TITRE_FORMULAIRES = 'Formulaires';
export const TEXTE_AUCUN_FORMULAIRE = 'Aucun formulaire n’est prévu pour votre site.';

/** L'écran d'un formulaire : retour, aide, natures de choix, intitulés (FR-117). */
export const TEXTE_RETOUR_FORMULAIRES = 'Formulaires';
export const TEXTE_AIDE_FORMULAIRE =
  'Vous réglez ici les choix proposés aux visiteurs et leurs prix. Les questions elles-mêmes sont posées avec vous à la création du site.';
export const TEXTE_TITRE_INTROUVABLE = 'Page introuvable';
export const TEXTE_FORMULAIRE_INTROUVABLE = 'Ce formulaire n’existe pas.';
export const TEXTE_UN_SEUL_CHOIX = 'Un seul choix';
export const TEXTE_PLUSIEURS_CHOIX = 'Plusieurs choix possibles';
export const TEXTE_INTITULE_CHOIX = 'Choix';
export const TEXTE_INTITULE_PRIX = 'Prix';
export const TEXTE_SUFFIXE_EUROS = '€';

/** L'écran d'un formulaire : gestes sur les choix, bornes, confirmation et refus (FR-117). */
export const TEXTE_FORMULAIRE_AJOUTER = 'Ajouter un choix';
export const TEXTE_FORMULAIRE_LISTE_COMPLETE = 'La liste est complète (30 choix au plus).';
export const TEXTE_FORMULAIRE_GARDER_UN = 'Gardez au moins un choix.';
export const TEXTE_FORMULAIRE_RETIRER = 'Retirer';
export const TEXTE_FORMULAIRE_MONTER = 'Monter';
export const TEXTE_FORMULAIRE_DESCENDRE = 'Descendre';
export const TEXTE_FORMULAIRE_ENREGISTRE =
  'Modifications enregistrées. Elles seront visibles sur le site après publication.';
export const TEXTE_FORMULAIRE_A_CORRIGER = 'Rien n’est enregistré : corrigez les choix signalés.';

/**
 * Une traduction par raison de refus du noyau (`RaisonRefusOption`), exigée au
 * typage par `satisfies` ; la table reste lisible par n'importe quelle chaîne,
 * puisque l'îlot la consulte avec la raison reçue de la route.
 */
export const TEXTES_REFUS_FORMULAIRE: Readonly<Record<string, string>> = {
  'prix-invalide': 'Un montant en euros, par exemple 12 ou 12,50.',
  'prix-hors-borne': 'Un montant en euros, par exemple 12 ou 12,50.',
  'prix-manquant': 'Un montant en euros, par exemple 12 ou 12,50.',
  'prix-interdit': 'Ce choix ne porte pas de prix.',
  'libelle-trop-long': 'Un choix de 80 caractères au plus.',
  'libelle-en-double': 'Ce choix existe déjà.',
  'libelle-vide': 'Donnez un nom à ce choix.',
  'libelle-saut-de-ligne': 'Un choix sur une seule ligne.',
  'nombre-options': 'Gardez au moins un choix.',
} satisfies Record<RaisonRefusOption, string>;
export const TEXTE_REFUS_FORMULAIRE_INCONNU = 'Cette valeur n’est pas acceptée.';

/** Aperçu d'une page (change 011, ticket 08) : le bandeau et les liens, sans terme de développeur (FR-117). */
export const TEXTE_BANDEAU_APERCU = 'Aperçu — cette page n’est pas encore en ligne.';
export const TEXTE_LIEN_RETOUR_APERCU = 'Revenir à la page';
export const TEXTE_BOUTON_VOIR_APERCU = 'Voir l’aperçu';

/** L'écran Publier (change 011, ticket 10) : récapitulatif de ce qui serait mis en ligne (FR-117). */
export const TEXTE_BOUTON_PUBLIER = 'Publier';
export const TEXTE_TITRE_PUBLIER = 'Publier';
export const TEXTE_INTRO_PUBLIER = 'Voici ce qui va être mis en ligne. Rien ne part tant que vous n’avez pas confirmé.';
export const TEXTE_SECTION_PAGES_PUBLIER = 'Pages';
export const TEXTE_SECTION_REGLAGES_PUBLIER = 'Réglages';
export const TEXTE_SECTION_FORMULAIRES_PUBLIER = 'Formulaires de devis';
export const TEXTE_SECTION_IMAGES_REDECRITES_PUBLIER = 'Images dont la description change';
export const TEXTE_SECTION_IMAGES_EFFACEES_PUBLIER = 'Images qui seront définitivement effacées';
export const TEXTE_IMAGES_EFFACEES_EXPLICATION =
  'Ces images ne sont plus utilisées sur votre site. Elles seront effacées et ne pourront pas être récupérées.';
export const TEXTE_LIEN_VOIR_APERCU = 'Voir l’aperçu';
export const TEXTE_RIEN_A_PUBLIER = 'Il n’y a rien à publier pour le moment.';
export const TEXTE_REVENIR_A_MES_PAGES = 'Revenir à mes pages';
export const TEXTE_BOUTON_ANNULER_PUBLIER = 'Annuler';
/** La mise en ligne depuis le récapitulatif (change 011, ticket 15). */
export const TEXTE_BOUTON_PUBLIER_MAINTENANT = 'Publier maintenant';
export const TEXTE_PUBLICATION_EN_COURS = 'Publication…';
export const TEXTE_PUBLICATION_ENVOI_IMAGES = 'Envoi des images';
export const TEXTE_PUBLICATION_TERMINEE =
  "C'est publié. Votre site sera à jour dans quelques minutes. Vous pouvez continuer à travailler.";
export const TEXTE_PUBLICATION_CHANGEMENT =
  "Vos modifications ont changé depuis l'affichage de cette liste. Vérifiez-la à nouveau avant de publier.";
export const TEXTE_PUBLICATION_DEJA_EN_COURS =
  "Une publication est déjà en cours. Attendez qu'elle se termine, puis réessayez.";
export const TEXTE_PUBLICATION_ECHEC =
  "La publication n'a pas pu se faire. Rien n'a changé : votre site et vos modifications sont intacts. Réessayez dans quelques minutes.";
export const TEXTE_PUBLICATION_REFUS_DURABLE =
  "La publication n'a pas pu se faire, et réessayer n'y changera rien. Rien n'a changé : votre site et vos modifications sont intacts. Prévenez la personne qui s'occupe de votre site.";
export const TEXTE_PUBLICATION_INACHEVEE =
  "La publication n'est pas allée jusqu'au bout. Vos modifications sont gardées : réessayez dans quelques minutes.";
/** L'état de la dernière publication (change 011, ticket 18) : pastille du cadre et écran Publier (FR-090, FR-117). */
export const TEXTE_PUBLICATION_PASTILLE_EN_COURS = 'Mise en ligne en cours…';
export const TEXTE_PUBLICATION_PASTILLE_EN_LIGNE = 'Site à jour';
export const TEXTE_PUBLICATION_PASTILLE_PAS_ABOUTI = "La dernière mise en ligne n'a pas abouti";
export const TEXTE_PUBLICATION_PASTILLE_EN_TRAIN_DE_PARTIR = 'Publication en cours…';
export const TEXTE_PUBLICATION_ETAT_EN_COURS =
  'Mise en ligne en cours… Votre site sera à jour dans quelques minutes. Vous pouvez continuer à travailler.';
export const TEXTE_PUBLICATION_ETAT_EN_LIGNE = 'Votre site est à jour.';
export const TEXTE_PUBLICATION_LIEN_VOIR_MON_SITE = 'Voir mon site';
export const TEXTE_PUBLICATION_ETAT_PAS_ABOUTI =
  "La mise en ligne n'a pas abouti. Votre site est resté tel qu'il était, et vos modifications sont gardées.";
export const TEXTE_PUBLICATION_BOUTON_RELANCER = 'Relancer la mise en ligne';
export const TEXTE_PUBLICATION_RELANCE_ECHEC =
  "La mise en ligne n'a pas pu être relancée. Votre site et vos modifications sont intacts. Réessayez dans quelques minutes.";
export const LIBELLES_REGLAGES_PUBLIER: Readonly<Record<string, string>> = {
  coordonnees: TEXTE_CARTE_COORDONNEES,
  reseaux: TEXTE_CARTE_RESEAUX,
  mention: TEXTE_CARTE_MENTION,
};

/** Carte d'un emplacement de formulaire dans l'éditeur de page (change 012, ADR-0027). */
export const TEXTE_PHRASE_EMPLACEMENT_FORMULAIRE = 'Ses options et ses prix se règlent dans Formulaires.';
export const TEXTE_LIEN_REGLER_FORMULAIRE = 'Régler ce formulaire';

/**
 * L'annonce du seuil par origine (ADR-0028, FR-007) : un texte unique, sans
 * terme de développeur (FR-117), le même quelle que soit l'adresse soumise.
 */
export const TEXTE_ANNONCE_SEUIL =
  'Trop de tentatives de connexion depuis votre accès à internet. Merci de patienter une heure avant de réessayer.';

/** L'annonce d'une panne du compteur : un échec passager, jamais un seuil atteint. */
export const TEXTE_ANNONCE_PANNE = "La connexion n'a pas pu se faire. Réessayez dans quelques instants.";

/** L'écran « Demandes » : titre, état vide, suites, pastille (FR-117). */
export const TEXTE_TITRE_DEMANDES = 'Demandes';
export const TEXTE_AUCUNE_DEMANDE =
  'Aucune demande n’est encore arrivée. Les demandes envoyées depuis les formulaires du site paraîtront ici.';
export const TEXTES_SUITE_DEMANDE: Readonly<Record<string, string>> = {
  'a-renseigner': 'À renseigner',
  'sans-suite': 'Sans suite',
  'devis-envoye': 'Devis envoyé',
  commande: 'Commande',
};
export const TEXTE_EMAIL_NON_PARTI = 'E-mail non parti';

/** Le filtre et les pages de la liste des demandes (FR-070, FR-117). */
export const TEXTE_FILTRE_FORMULAIRE = 'Formulaire :';
export const TEXTE_FILTRE_TOUS = 'Tous';
export const TEXTE_DEMANDES_PLUS_RECENTES = 'Demandes plus récentes';
export const TEXTE_DEMANDES_PLUS_ANCIENNES = 'Demandes plus anciennes';
export const texteNumeroDePage = (page: number, total: number): string => `Page ${String(page)} sur ${String(total)}`;

/** Les nombres du site et de chaque formulaire, en haut de l'écran Demandes (FR-075 à FR-078, FR-117). */
const accord = (n: number, singulier: string, pluriel: string): string =>
  `${String(n)} ${n > 1 ? pluriel : singulier}`;
export const texteNombresDuSite = (demandes: number, commandes: number, retirees: number): string =>
  [
    accord(demandes, 'demande', 'demandes'),
    accord(commandes, 'commande', 'commandes'),
    ...(retirees > 0 ? [accord(retirees, 'retirée', 'retirées')] : []),
  ].join(' · ');
export const TEXTE_COLONNE_FORMULAIRE = 'Formulaire';
export const TEXTE_COLONNE_DEMANDES = 'Demandes';
export const TEXTE_COLONNE_COMMANDES = 'Commandes';
export const TEXTE_COLONNE_RETIREES = 'Retirées';
export const TEXTE_NOMBRES_PAR_FORMULAIRE = 'Nombres par formulaire';

/** Le détail d'une demande (FR-117). */
export const TEXTE_RETOUR_DEMANDES = '← Toutes les demandes';
export const texteTitreDemande = (reception: string): string => `Demande du ${reception}`;
export const TEXTE_EMAIL_DEMANDE_NON_PARTI = 'L’e-mail de cette demande n’a pas pu partir : elle n’est connue que d’ici.';
export const TEXTE_ORIGINE_FORMULAIRE = 'Formulaire';
export const TEXTE_ORIGINE_PAGE = 'Page';
export const TEXTE_TOTAL_INDICATIF = 'Total indicatif';
export const TEXTE_TOTAL_NON_ENGAGEANT = 'estimation non engageante';
export const TEXTE_SUITE_DEMANDE = 'Suite';
export const TEXTE_DEMANDE_INTROUVABLE = 'Cette demande n’est plus dans la liste';
export const TEXTE_REVENIR_AUX_DEMANDES = 'Revenir aux demandes';

/** Noter la suite d'une demande (FR-117). */
export const TEXTE_SUITE_NON_ENREGISTREE = "La suite n'a pas pu être enregistrée. Réessayez dans quelques instants.";
export const texteLibelleSuite = (reception: string): string => `Suite de la demande du ${reception}`;

/** Retirer une demande depuis son détail (FR-073, FR-117). */
export const TEXTE_BOUTON_RETIRER_DEMANDE = 'Retirer cette demande';
export const TEXTE_TITRE_RETRAIT = 'Retirer cette demande ?';
export const TEXTE_CORPS_RETRAIT =
  "Tout ce que les visiteurs ont envoyé — choix, coordonnées, message — sera effacé définitivement. Ce retrait ne peut pas être annulé. Chaque demande reste dans votre boîte e-mail si elle y est arrivée.";
export const TEXTE_MOTIF_RETRAIT = 'Raison du retrait';
export const TEXTE_MOTIF_ORDINAIRE =
  "Retrait ordinaire — la demande reste comptée parmi les retirées, et parmi les commandes si c’en était une.";
export const TEXTE_MOTIF_INDESIRABLE =
  "Demande indésirable — elle ne sera plus comptée nulle part.";
export const TEXTE_BOUTON_RETIRER = 'Retirer';
export const TEXTE_BOUTON_ANNULER_RETRAIT = 'Annuler';
export const TEXTE_RETRAIT_EN_COURS = 'Retrait en cours…';
export const TEXTE_RETRAIT_ECHEC =
  "Le retrait n’a pas pu se faire : aucune demande n’a été retirée. Réessayez dans quelques instants.";

/** Retirer plusieurs demandes en un geste depuis la liste (FR-074, FR-117). */
const nombreDeDemandes = (n: number): string => accord(n, 'demande', 'demandes');
export const texteDemandesSelectionnees = (n: number): string =>
  `${nombreDeDemandes(n)} ${n > 1 ? 'sélectionnées' : 'sélectionnée'}`;
export const texteCaseDemande = (reception: string, contact: string): string =>
  `Sélectionner la demande du ${reception}, ${contact}`;
export const TEXTE_TOUT_SELECTIONNER = 'Tout sélectionner sur cette page';
export const TEXTE_TOUT_DESELECTIONNER = 'Tout désélectionner';
export const TEXTE_BOUTON_RETIRER_SELECTION = 'Retirer…';
export const texteTitreRetraitGroupe = (n: number): string =>
  n === 1 ? TEXTE_TITRE_RETRAIT : `Retirer ${nombreDeDemandes(n)} ?`;
export const texteCorpsRetraitGroupe = (n: number): string =>
  `${nombreDeDemandes(n)} ${n > 1 ? 'vont être retirées' : 'va être retirée'}. Tout ce que les visiteurs ont envoyé — choix, coordonnées, message — sera effacé définitivement. Ce retrait ne peut pas être annulé. Chaque demande reste dans votre boîte e-mail si elle y est arrivée.`;
export const texteMotifOrdinaireGroupe = (n: number): string =>
  n === 1
    ? TEXTE_MOTIF_ORDINAIRE
    : 'Retrait ordinaire — les demandes restent comptées parmi les retirées, et parmi les commandes si c’en était.';
export const texteMotifIndesirableGroupe = (n: number): string =>
  n === 1 ? TEXTE_MOTIF_INDESIRABLE : 'Demande indésirable — elles ne seront plus comptées nulle part.';

/** Retour d'une page à sa version publiée (change 015, ticket 01) : sans terme de développeur (FR-117). */
export const TEXTE_BOUTON_REVENIR_VERSION_PUBLIEE = 'Revenir à la version publiée';
export const TEXTE_BOUTON_GARDER_MODIFICATIONS = 'Garder mes modifications';
export const TEXTE_REVENIR_EN_COURS = 'Retour en cours…';
export const TEXTE_TITRE_CONFIRMATION_REVENIR = 'Revenir à la version publiée ?';
export const TEXTE_REVENIR_PUBLICATION_EN_COURS =
  'Une publication est en cours. Vous pourrez revenir à la version publiée quand elle sera terminée.';
export const TEXTE_AVERTISSEMENT_REVENIR_COORDONNEES = 'Les modifications des coordonnées seront perdues.';
export const TEXTE_AVERTISSEMENT_REVENIR_RESEAUX = 'Les modifications des réseaux sociaux seront perdues.';
export const TEXTE_AVERTISSEMENT_REVENIR_MENTION = 'Les modifications de la mention d’information seront perdues.';
export const texteAvertissementRevenirFormulaire = (nom: string): string =>
  `Les modifications du formulaire « ${nom} » seront perdues.`;
export const TEXTE_NATURE_PAGE = 'La page';
export function texteAvertissementRevenir(nom: string, nature: string, jamaisPubliee: boolean): string {
  const reprise = jamaisPubliee ? 'son contenu de départ' : 'sa version publiée';
  return `Les modifications de « ${nom} » seront perdues. ${nature} reprend ${reprise}.`;
}

// --- Code de secours (change 016, ticket 01) ---
export const TEXTE_TITRE_CODE_DE_SECOURS = 'Code de secours';
export const TEXTE_LIEN_CODE_DE_SECOURS = 'Code de secours';
export const TEXTE_AUCUN_CODE_DE_SECOURS = "Aucun code de secours n'est en place.";
export const TEXTE_BOUTON_CREER_CODE_DE_SECOURS = 'Créer le code de secours';
export function texteCodeDeSecoursEnPlace(date: string): string {
  return `Un code de secours est en place depuis le ${date}.`;
}
export const TEXTE_TITRE_NOUVEAU_CODE_DE_SECOURS = 'Votre nouveau code de secours';
export const TEXTE_EN_TETE_CODE_DE_SECOURS =
  "Le code de secours vous permet d'entrer si vous n'avez plus accès à votre boîte e-mail. Il ne sert qu'une fois ; un nouveau vous est alors donné.";
export const TEXTE_BOUTON_REMPLACER_CODE_DE_SECOURS = 'Remplacer le code de secours';
export const TEXTE_INVITE_RECOPIER_CODE_DE_SECOURS = 'Recopiez-le ou imprimez cette page, et rangez le papier en lieu sûr.';
export const TEXTE_CODE_DE_SECOURS_NE_REPARAIT_PAS = "Ce code ne s'affichera plus. L'ancien ne permet plus d'entrer.";
export const TEXTE_TITRE_CONFIRMER_REMPLACEMENT_CODE_DE_SECOURS = 'Remplacer le code de secours ?';
export const TEXTE_CONFIRMER_REMPLACEMENT_CODE_DE_SECOURS =
  "L'ancien code ne permettra plus d'entrer. Les autres appareils connectés devront se reconnecter.";
export const TEXTE_BOUTON_CONFIRMER_REMPLACEMENT_CODE_DE_SECOURS = 'Remplacer';
export const TEXTE_LIEN_ANNULER = 'Annuler';
export const TEXTE_BOUTON_IMPRIMER = 'Imprimer';
export const TEXTE_LIEN_CONTINUER = 'Continuer';
export const TEXTE_LIEN_CONTINUER_ACCUEIL = "Continuer vers l'accueil";
export const TEXTE_AUTRES_APPAREILS_RECONNEXION = 'Les autres appareils connectés devront se reconnecter.';

/** Écran de saisie du code de secours (change 016, ticket 02). */
export const TEXTE_TITRE_REPRISE = 'Entrer avec le code de secours';
export const TEXTE_LIEN_REPRISE = "Je n'ai plus accès à ma boîte e-mail";
export const TEXTE_INVITE_REPRISE = 'Saisissez le code de secours que vous avez noté sur papier.';
export const TEXTE_LIBELLE_CODE_DE_SECOURS = 'Code de secours';
export const TEXTE_BOUTON_REPRISE = 'Entrer';
export const TEXTE_REFUS_REPRISE = "Ce code n'a pas permis d'entrer. Vérifiez chaque signe, puis réessayez.";
export const TEXTE_LIEN_RETOUR_CONNEXION = '← Revenir à la connexion par e-mail';

// Écran « Adresse e-mail » (change 017) — jamais « adresse autorisée » (FR-117).
export const TEXTE_TITRE_ADRESSE_EMAIL = 'Adresse e-mail';
export const TEXTE_LIEN_ADRESSE_EMAIL = 'Adresse e-mail';
/** L'écran « Aide » (change 025, ticket 03) : le lien posé en bas des Réglages. */
export const TEXTE_LIEN_AIDE = 'Aide';
export const TEXTE_LABEL_NOUVELLE_ADRESSE = 'Nouvelle adresse';
export const TEXTE_BOUTON_CHANGER_ADRESSE = "Changer d'adresse";
export const TEXTE_ADRESSE_EN_PLACE = 'Vos codes de connexion et vos demandes de devis arrivent à :';
export function texteChangementAdresseImpossible(adresse: string): string {
  return `Le changement d'adresse n'est pas possible pour le moment. Votre adresse reste ${adresse}.`;
}

// Écran « Adresse e-mail » — proposer une nouvelle adresse (change 017, ticket 02).
export const TEXTE_REFUS_ADRESSE_FORME = 'Cette adresse ne semble pas complète. Exemple : prenom@exemple.fr';
export const TEXTE_REFUS_ADRESSE_DEJA_EN_PLACE = "C'est déjà votre adresse.";
export function texteChangementAdresseEchoue(adresse: string): string {
  return `Le changement n'a pas pu se faire. Rien n'a changé : votre adresse reste ${adresse}. Réessayez dans quelques minutes.`;
}
export const TEXTE_PLAFOND_MESSAGES_REMPLACEMENT = 'Trop de messages sont partis en peu de temps. Réessayez dans une heure.';
export function texteMessageVaArriver(nouvelle: string): string {
  return `Un message va arriver à ${nouvelle}. Il vient de notre hébergeur, Cloudflare, et il est écrit en anglais. Ouvrez-le et cliquez sur le bouton « Verify email address ». Revenez ensuite ici.`;
}
export const TEXTE_BOUTON_JAI_CLIQUE = "J'ai cliqué sur le bouton";
export const TEXTE_LIEN_REVENIR_AUX_REGLAGES = 'Revenir aux réglages';
export function texteAdresseResteEnPlace(adresse: string): string {
  return `Tant que ce n'est pas terminé, votre adresse reste ${adresse}.`;
}

// Écran « Adresse e-mail » — le code de remplacement (change 017, ticket 03).
export const TEXTE_CLIC_PAS_ENCORE_ENREGISTRE =
  "Le clic n'a pas encore été enregistré. Vérifiez vos courriers indésirables, cliquez sur le bouton du message, puis réessayez.";
export const TEXTE_CONFIRMATION_RECENTE =
  "Votre clic est bien enregistré. Il faut encore un instant avant que le code puisse partir. Patientez une minute, puis appuyez de nouveau sur « J'ai cliqué sur le bouton ».";
export const TEXTE_CONFIRMATION_RECENTE_APRES_CODE =
  "Votre clic est bien enregistré. Il faut encore un instant avant qu'un nouveau code puisse partir. Patientez une minute, puis appuyez de nouveau sur « Recevoir un nouveau code ». Le code reçu reste bon en attendant.";
export function texteCodeEstParti(nouvelle: string): string {
  return `Un code vient de partir vers ${nouvelle}.`;
}
export function texteCodeNaPasPuPartir(nouvelle: string): string {
  return `Le code n'a pas pu partir vers ${nouvelle}. Patientez une minute, puis appuyez de nouveau sur « J'ai cliqué sur le bouton ».`;
}
export const TEXTE_RECOPIER_LE_CODE = 'Recopiez-le ici. Il reste bon quinze minutes.';
export const TEXTE_LABEL_CODE = 'Code';
export const TEXTE_BOUTON_VALIDER = 'Valider';
export const TEXTE_BOUTON_NOUVEAU_CODE = 'Recevoir un nouveau code';

// Écran « Adresse e-mail » — le remplacement abouti (change 017, ticket 04).
export function texteAdresseChangee(nouvelle: string): string {
  return `C'est fait : votre adresse est désormais ${nouvelle}. Vos codes de connexion et vos demandes de devis y arriveront. Vos autres appareils devront se reconnecter.`;
}
export function texteAncienneAdressePrevenue(ancienne: string): string {
  return `Un message a prévenu votre ancienne adresse, ${ancienne}.`;
}
// Écran « Adresse e-mail » — les refus du code (change 017, ticket 05) : quel geste reprendre.
export const TEXTE_CODE_A_RETAPER = 'Ce code ne correspond pas. Vérifiez chaque signe, puis réessayez.';
export const TEXTE_CODE_A_REDEMANDER = 'Ce code ne peut plus servir. Demandez-en un nouveau.';

/** Le geste du cadre qui ferme la session de ce navigateur (change 032, ticket 01). */
export const TEXTE_BOUTON_SE_DECONNECTER = 'Se déconnecter';
export const TEXTE_DECONNEXION_ECHEC =
  "La déconnexion n'a pas pu se faire : votre administration est encore ouverte sur cet appareil. " +
  'Réessayez dans quelques instants.';
