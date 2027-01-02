/**
 * Le magasin des médias en brouillon — ticket 04
 * (openspec/changes/004-bibliotheque-de-medias/tickets/04-reserve-persister-servir.md),
 * candidat ADR `medias-deux-magasins-un-par-etat`.
 *
 * Zone `platform` (docs/architecture.md, I1) : n'importe que `core/`
 * (`FormatImageAdmis`, `DimensionsImage` de `core/medias/ingestion.ts`) —
 * jamais `admin/`, `render/`, `site/`, ni un autre fichier de `platform/`
 * (même matrice que `src/platform/auth/magasin.ts`/
 * `src/platform/brouillons/magasin.ts`). Ce magasin ne redécide jamais du
 * format : il persiste et relit ce que `core/medias/ingestion.ts` a déjà
 * déduit — jamais un `typeDeclare` ni une extension (SC-04d).
 *
 * Table `medias` (`migrations/0005_medias_brouillon.sql`, SC-04a, renommée
 * par `migrations/0009_medias.sql`) : une ligne par image, clé `id`
 * (identifiant opaque engendré ici à la persistance). Ses trois colonnes de
 * l'état publié (`publiee_le`, `description_publiee`, `empreinte_depot`)
 * n'ont encore aucun lecteur : ce magasin ne connaît que la réserve
 * brouillon.
 *
 * Ticket 10 (openspec/changes/004-bibliotheque-de-medias/tickets/
 * 10-signaler-images-orphelines.md, SC-10a/b) : `listerMediasBrouillon` et
 * `obtenirFicheMediaBrouillon` reçoivent désormais l'ensemble des références
 * brouillon EN DONNÉES (`ReadonlySet<string>`), jamais en l'interrogeant —
 * ce magasin n'importe toujours que `core/` (ici aussi `imageEffacable`,
 * `core/medias/references.ts`, ticket 02), jamais
 * `src/platform/brouillons/magasin.ts` qui les lit réellement (même matrice
 * qu'énoncée ci-dessous : jamais un autre fichier de `platform/`) — c'est
 * l'appelant commun, la route `.astro`, qui lit les deux magasins et compose.
 * L'ensemble PUBLIÉ (emplacements sans brouillon) est lui aussi reçu en
 * données, calculé par `core/medias/references.ts` (change 011, ticket 03).
 *
 * `assurerTableMedias` (même geste défensif que `assurerTableBrouillons`,
 * `src/platform/brouillons/magasin.ts`, et `assurerTableSessions`,
 * `src/platform/session/index.ts`) crée cette table si elle est absente —
 * en rejouant la migration elle-même, lue à la construction, pour que le
 * schéma n'ait qu'une définition. Ticket 07
 * (openspec/changes/004-bibliotheque-de-medias/tickets/07-fiche-renommer-decrire.md,
 * SC-07a/SC-07b) y ajoute deux colonnes NULLABLES, `nom_affichage` et
 * `description` — `migrations/0006_medias_brouillon_affichage.sql` en reste
 * la seule définition, rejouée ici énoncé par énoncé (D1 n'exécute qu'un
 * énoncé par `prepare`, et la migration porte deux `alter table` distincts,
 * d'où le découpage par `separerRequetes`).
 */
import type { DimensionsImage, FormatImageAdmis } from '../../core/medias/ingestion.ts';
import { imageEffacable } from '../../core/medias/references.ts';
import type { FicheMedia } from '../../core/medias/fiche.ts';
import ddlMediasBrouillon from '../../../migrations/0005_medias_brouillon.sql?raw';
import ddlMediasBrouillonAffichage from '../../../migrations/0006_medias_brouillon_affichage.sql?raw';
import ddlMedias from '../../../migrations/0009_medias.sql?raw';
import ddlMediasEffacees from '../../../migrations/0014_medias_effacees.sql?raw';

const TABLE_MEDIAS = 'medias';

/** Limite D1 « Maximum string, BLOB or table row size » (developers.cloudflare.com/d1/platform/limits) — plus basse que `POIDS_MAX_OCTETS_IMAGE` (2 × 1024 × 1024) de `core/`. */
export const CAPACITE_MAX_OCTETS_LIGNE_D1 = 2_000_000;

/** Le sous-ensemble de D1 dont ce magasin a besoin (duck-typé, cf. D1Database). */
export interface DB {
  prepare(query: string): {
    bind(...valeurs: unknown[]): {
      run(): Promise<unknown>;
      all(): Promise<{ results: unknown[] }>;
    };
  };
}

let schemaMediasAssure: Promise<void> | null = null;

/**
 * Découpe un fichier `.sql` en énoncés individuels (commentaires `--`
 * retirés) : D1 n'exécute qu'un énoncé par `prepare`, d'où ce découpage
 * (même geste que `separerRequetes` de
 * `tests/integration/fiche-renommer-decrire.test.ts`).
 */
function separerRequetes(sql: string): string[] {
  return sql
    .split('\n')
    .map((ligne) => ligne.replace(/--.*/, ''))
    .join('\n')
    .split(';')
    .map((requete) => requete.trim())
    .filter(Boolean);
}

/**
 * Rejoue `migrations/0005_medias_brouillon.sql` — lue telle quelle, jamais
 * recopiée : la migration est la seule définition de la table (son `create
 * table if not exists` rend le rejeu inoffensif). Même promesse défensive
 * que `assurerTableBrouillons`/`assurerTableSessions` sur une D1 où elle
 * n'aurait pas encore été appliquée. Rejoue ensuite, énoncé par énoncé,
 * `migrations/0006_medias_brouillon_affichage.sql` (ticket 07) qui ajoute
 * `nom_affichage` puis `description` — cette migration est la seule
 * définition de ces deux colonnes, jamais recopiée ici. `alter table` échoue
 * sans effet observable sur une D1 qui les porte déjà, l'échec est donc
 * avalé (même geste que `dernier_usage_le` dans `assurerTableSessions`,
 * `src/platform/session/index.ts`).
 *
 * `migrations/0009_medias.sql` renomme la table en `medias` : 0005 et 0006
 * ne se rejouent donc que si `medias` n'existe pas encore — sinon le
 * `create table if not exists medias_brouillon` de 0005 recréerait, à côté
 * de `medias`, une table vide que plus rien ne lit. 0009 se rejoue ensuite
 * énoncé par énoncé, échecs avalés : le renommage échoue sans effet quand
 * `medias` existe déjà, chaque `alter table` quand sa colonne est posée.
 *
 * Un échec n'est pas retenu : après une panne passagère de la base, l'appel
 * suivant recommence.
 */
export async function assurerTableMedias(db: DB): Promise<void> {
  schemaMediasAssure ??= (async () => {
    if (!(await tableExiste(db, TABLE_MEDIAS))) {
      await db.prepare(ddlMediasBrouillon).bind().run();
      await rejouerEnAvalantLesEchecs(db, ddlMediasBrouillonAffichage);
    }
    await rejouerEnAvalantLesEchecs(db, ddlMedias);
    await rejouerEnAvalantLesEchecs(db, ddlMediasEffacees);
  })();
  try {
    await schemaMediasAssure;
  } catch (erreur) {
    schemaMediasAssure = null;
    throw erreur;
  }
}

/** Vrai si la table existe : une lecture vide y réussit, et échoue sur une table absente. */
async function tableExiste(db: DB, table: string): Promise<boolean> {
  try {
    await db.prepare(`select 1 from ${table} limit 0`).bind().all();
    return true;
  } catch {
    return false;
  }
}

/** Rejoue une migration énoncé par énoncé ; un énoncé déjà appliqué échoue sans effet. */
async function rejouerEnAvalantLesEchecs(db: DB, migration: string): Promise<void> {
  for (const requete of separerRequetes(migration)) {
    try {
      await db.prepare(requete).bind().run();
    } catch {
      // déjà appliqué : sans effet.
    }
  }
}

/** Une image admise, prête à être persistée (SC-04a) — le format et les dimensions sont ceux déduits par `core/medias/ingestion.ts`, jamais recalculés ici. */
export interface MediaAdmisAPersister {
  readonly nomOrigine: string;
  readonly format: FormatImageAdmis;
  readonly dimensions: DimensionsImage;
  readonly octets: Uint8Array<ArrayBuffer>;
}

/** Une image en brouillon relue depuis le magasin (SC-04b) : le type déduit, jamais recopié du téléversement. */
export interface MediaBrouillon {
  readonly format: FormatImageAdmis;
  readonly octets: Uint8Array<ArrayBuffer>;
}

function engendrerIdentifiantMedia(): string {
  return crypto.randomUUID();
}

/** Les octets tels que D1 les rend (`ArrayBuffer`) convertis en `Uint8Array`, sans copie. */
function versOctets(valeur: unknown): Uint8Array<ArrayBuffer> {
  return new Uint8Array(valeur as ArrayBuffer);
}

/**
 * Persiste une image admise au magasin brouillon (SC-04a) : identité
 * engendrée ici (opaque, jamais devinable depuis l'extérieur), nom
 * d'origine, dimensions et type déduit tels que reçus — jamais recalculés.
 * L'état publié n'est jamais touché (aucune écriture hors de cette table).
 * Fonction totale : si les octets et le nom d'origine ne tiendraient pas
 * dans une ligne D1 (`CAPACITE_MAX_OCTETS_LIGNE_D1`), rend un refus au titre
 * du poids plutôt que de tenter l'INSERT. Sinon, rend l'identifiant engendré.
 */
export async function persisterMediaBrouillon(
  db: DB,
  media: MediaAdmisAPersister,
  maintenant: number,
): Promise<{ persiste: true; id: string } | { persiste: false; motif: 'poids' }> {
  const poidsLigne =
    media.octets.length + new TextEncoder().encode(media.nomOrigine).length + 256; // 256 = marge pour id, format et entiers de la ligne
  if (poidsLigne > CAPACITE_MAX_OCTETS_LIGNE_D1) {
    return { persiste: false, motif: 'poids' };
  }
  await assurerTableMedias(db);
  const id = engendrerIdentifiantMedia();
  await db
    .prepare(
      `insert into ${TABLE_MEDIAS} (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le)
       values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
    )
    .bind(
      id,
      media.nomOrigine,
      media.format,
      media.dimensions.largeur,
      media.dimensions.hauteur,
      media.octets.length,
      media.octets,
      maintenant,
    )
    .run();
  return { persiste: true, id };
}

interface LigneMediaBrute {
  readonly format: string;
  readonly octets: unknown;
}

/**
 * Relit une image en brouillon par son identifiant, ou `null` si aucune ne
 * correspond (SC-04c, à charge de l'appelant d'en faire un 404 après le
 * garde de session). Le `format` rendu est toujours celui déduit à
 * l'ingestion, stocké tel quel — jamais redécidé ici (SC-04d).
 */
export async function obtenirMediaBrouillon(db: DB, id: string): Promise<MediaBrouillon | null> {
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(`select format, octets from ${TABLE_MEDIAS} where id = ?1`)
    .bind(id)
    .all();
  const ligne = (resultat.results as LigneMediaBrute[]).at(0);
  if (!ligne) return null;
  return { format: ligne.format as FormatImageAdmis, octets: versOctets(ligne.octets) };
}

/**
 * Une image en brouillon relue pour la grille de l'`Écran : Médias`
 * (ticket 05, openspec/changes/004-bibliotheque-de-medias/tickets/
 * 05-ecran-medias.md, SC-05a) et pour les sélecteurs d'image de l'éditeur :
 * l'identité, le nom d'AFFICHAGE et la description, JAMAIS les octets (poids
 * d'une ligne entière, servis à part par la route dédiée
 * `src/pages/admin/medias/[id]/octets.ts`). `nomAffichage` et `description`
 * retombent comme dans `MediaFiche` plus bas : sur le nom d'origine tant que
 * l'image n'a pas été renommée, sur la chaîne vide tant qu'elle n'a pas été
 * décrite — la grille, sa recherche (par nom et description, spec vivante
 * `bibliotheque-de-medias` § Recherche d'une image) et les sélecteurs
 * désignent ainsi l'image comme la fiche la désigne.
 *
 * `effacable` (ticket 10, SC-10a/b) : vraie quand plus aucun emplacement,
 * publié ou brouillon, ne référence l'image (`imageEffacable`, ticket 02) —
 * la marque, côté vue, d'une image vouée à l'effacement à la prochaine
 * publication (FR-038).
 */
export interface MediaListe {
  readonly id: string;
  readonly nomAffichage: string;
  readonly description: string;
  readonly effacable: boolean;
  /**
   * L'adresse de la vignette (change 011, ticket 02, ADR-0020) : la route
   * gardée des octets quand la base les garde, sinon l'adresse statique de
   * la variante originale empaquetée. Absente pour une image qui vient
   * d'être téléversée (la route gardée, par défaut côté vue).
   */
  readonly vignette?: string;
}

/** Les adresses statiques des variantes originales empaquetées, par identité d'image. */
export type AdressesStatiques = ReadonlyMap<string, string>;

const AUCUNE_ADRESSE_STATIQUE: AdressesStatiques = new Map();

/** La route gardée qui sert les octets d'une image gardée en base. */
function adresseOctetsGardes(id: string): string {
  return `/admin/medias/${id}/octets`;
}

/** Octets gardés en base : la route gardée ; sinon la variante empaquetée, si le site en porte une. */
function adresseVignette(id: string, octetsGardes: number, statiques: AdressesStatiques): string {
  if (octetsGardes > 0) return adresseOctetsGardes(id);
  return statiques.get(id) ?? adresseOctetsGardes(id);
}

interface LigneMediaListeBrute {
  readonly id: string;
  readonly nom_origine: string;
  readonly nom_affichage: string | null;
  readonly description: string | null;
  readonly octets_gardes: number;
}

/**
 * Les identités de `ids` qu'on ne peut pas poser, dans l'ordre reçu, sans
 * doublon : ni ligne de la bibliothèque, ni image de départ que le site
 * empaquette (`empaquetees`). Une image qu'une publication a effacée
 * (`medias_effacees`) ne compte pas comme empaquetée : le site en service garde
 * sa fiche jusqu'à sa reconstruction. Sert à refuser la pose d'une image absente
 * (défauts de recette du 2026-11-03 et du 2026-11-07) : la publication déposerait
 * sinon une page qui pose une image manquante, et la reconstruction échouerait.
 */
export async function imagesAbsentes(
  db: DB,
  ids: readonly string[],
  empaquetees: ReadonlySet<string>,
): Promise<string[]> {
  await assurerTableMedias(db);
  const absentes: string[] = [];
  for (const id of new Set(ids)) {
    const lignes = await db
      .prepare(
        `select 1 where exists (select 1 from ${TABLE_MEDIAS} where id = ?1)
           or (?2 = 1 and not exists (select 1 from medias_effacees where id = ?1))`,
      )
      .bind(id, empaquetees.has(id) ? 1 : 0)
      .all();
    if (lignes.results.length === 0) absentes.push(id);
  }
  return absentes;
}

/**
 * Inscrit les images que le contenu pose au départ (leurs fiches) dans la
 * table `medias` (change 011, ticket 02) : sans octets (BLOB de longueur
 * nulle, la colonne reste `NOT NULL`), marquées publiées (`publiee_le`,
 * `description_publiee` reprise de la fiche). Idempotente : une image déjà
 * inscrite — posée au départ ou téléversée — n'est jamais retouchée. Une
 * image qu'une publication a effacée (`medias_effacees`) n'est jamais
 * réinscrite : le site en service empaquette encore sa fiche jusqu'à sa
 * reconstruction (défaut de recette du 2026-11-03).
 */
export async function inscrireImagesDeDepart(
  db: DB,
  fiches: readonly FicheMedia[],
  maintenant: number,
): Promise<void> {
  await assurerTableMedias(db);
  for (const fiche of fiches) {
    await db
      .prepare(
        `insert or ignore into ${TABLE_MEDIAS}
           (id, nom_origine, format, largeur, hauteur, poids_octets, octets, creee_le, description, publiee_le, description_publiee)
         select ?1, ?2, ?3, ?4, ?5, 0, x'', ?6, ?7, ?6, ?7
         where not exists (select 1 from medias_effacees where id = ?1)`,
      )
      .bind(fiche.id, fiche.nomOrigine, fiche.format, fiche.largeur, fiche.hauteur, maintenant, fiche.description)
      .run();
  }
}

/**
 * Liste toutes les images de la réserve brouillon, la plus récente en tête
 * (SC-05a). Une réserve vide rend un tableau vide (SC-05b), sans branche
 * dédiée : la table nouvellement créée par `assurerTableMedias` n'a
 * simplement aucune ligne. La recherche elle-même (SC-05f/g) est un filtre
 * en mémoire côté `admin/` sur ce résultat, jamais un second lieu de
 * requête — ce magasin n'a donc qu'une seule fonction de lecture de liste.
 *
 * `referencesBrouillon` (ticket 10) : l'ensemble des identités de médias
 * encore référencées par au moins un emplacement en brouillon, toutes pages
 * confondues — REÇU en paramètre (dérivé par `referencesDuContenuCourant`,
 * `src/core/medias/references.ts`, change 011, ticket 03), jamais relu ici (ce magasin
 * n'importe toujours que `core/`, voir le commentaire de fichier). Sert à
 * dériver `effacable` par image, via `imageEffacable`.
 */
export async function listerMediasBrouillon(
  db: DB,
  referencesBrouillon: ReadonlySet<string>,
  statiques: AdressesStatiques = AUCUNE_ADRESSE_STATIQUE,
  referencesPubliees: ReadonlySet<string> = new Set(),
): Promise<MediaListe[]> {
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(
      `select id, nom_origine, nom_affichage, description, length(octets) as octets_gardes
       from ${TABLE_MEDIAS} order by creee_le desc`,
    )
    .bind()
    .all();
  return (resultat.results as LigneMediaListeBrute[]).map((ligne) => ({
    id: ligne.id,
    nomAffichage: ligne.nom_affichage ?? ligne.nom_origine,
    description: ligne.description ?? '',
    effacable: imageEffacable(ligne.id, referencesPubliees, referencesBrouillon),
    vignette: adresseVignette(ligne.id, ligne.octets_gardes, statiques),
  }));
}

/**
 * Une image en brouillon relue pour l'`Écran : Fiche d'une image` (ticket
 * 07, SC-07a/SC-07b) : l'identité, le nom d'ORIGINE (jamais modifié par le
 * renommage, SC-07a), le nom d'AFFICHAGE et la description tels que
 * l'éditrice les a saisis. `nomAffichage` retombe sur `nomOrigine` tant que
 * l'éditrice n'a jamais renommé l'image (colonne NULLABLE, `migrations/
 * 0006_medias_brouillon_affichage.sql`) ; `description` retombe sur la
 * chaîne vide tant qu'elle n'a jamais été saisie — jamais `null` rendu à
 * l'appelant, qui n'a pas à distinguer les deux cas. Le format déduit est
 * rendu pour composer, côté appelant, le `Content-Type`/`alt` de l'aperçu
 * sans une seconde lecture.
 *
 * `effacable` (ticket 10, SC-10a/b) : même dérivation que `MediaListe`
 * ci-dessus.
 */
export interface MediaFiche {
  readonly id: string;
  readonly nomOrigine: string;
  readonly nomAffichage: string;
  readonly description: string;
  readonly format: FormatImageAdmis;
  readonly effacable: boolean;
  /** Même adresse de vignette que `MediaListe.vignette`. */
  readonly vignette?: string;
}

interface LigneFicheMediaBrute {
  readonly nom_origine: string;
  readonly nom_affichage: string | null;
  readonly description: string | null;
  readonly format: string;
  readonly octets_gardes: number;
}

/**
 * Relit la fiche d'une image en brouillon par son identifiant, ou `null` si
 * aucune ne correspond (même contrat que `obtenirMediaBrouillon` : à charge
 * de l'appelant d'en faire un 404 après le garde de session).
 *
 * `referencesBrouillon` (ticket 10) : même paramètre, reçu en données, que
 * `listerMediasBrouillon` ci-dessus.
 */
export async function obtenirFicheMediaBrouillon(
  db: DB,
  id: string,
  referencesBrouillon: ReadonlySet<string>,
  statiques: AdressesStatiques = AUCUNE_ADRESSE_STATIQUE,
  referencesPubliees: ReadonlySet<string> = new Set(),
): Promise<MediaFiche | null> {
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(
      `select nom_origine, nom_affichage, description, format, length(octets) as octets_gardes
       from ${TABLE_MEDIAS} where id = ?1`,
    )
    .bind(id)
    .all();
  const ligne = (resultat.results as LigneFicheMediaBrute[]).at(0);
  if (!ligne) return null;
  return {
    id,
    nomOrigine: ligne.nom_origine,
    nomAffichage: ligne.nom_affichage ?? ligne.nom_origine,
    description: ligne.description ?? '',
    format: ligne.format as FormatImageAdmis,
    effacable: imageEffacable(id, referencesPubliees, referencesBrouillon),
    vignette: adresseVignette(id, ligne.octets_gardes, statiques),
  };
}

/**
 * Une image en brouillon existe-t-elle encore (par son identifiant) ? Geste
 * partagé par `renommerMediaBrouillon`/`decrireMediaBrouillon` pour rendre
 * un refus `'introuvable'` plutôt que d'exécuter une écriture sans effet sur
 * un identifiant inconnu (même garde que `obtenirMediaBrouillon`/
 * `obtenirFicheMediaBrouillon`, sans en payer la lecture complète). La route
 * de suppression (`src/pages/admin/medias/[id]/supprimer.ts`) s'en sert
 * pour rendre 404 sur un identifiant inconnu sans toucher aux emplacements.
 */
export async function existeMediaBrouillon(db: DB, id: string): Promise<boolean> {
  await assurerTableMedias(db);
  const resultat = await db.prepare(`select id from ${TABLE_MEDIAS} where id = ?1`).bind(id).all();
  return resultat.results.length > 0;
}

/**
 * Renomme une image en brouillon (SC-07a) : écrit SEULEMENT `nom_affichage`
 * — `nom_origine` n'est jamais touché ici (SC-04d/SC-07a, nom d'origine
 * conservé à part). Fonction totale : rend `{ renomme: false, motif:
 * 'introuvable' }` plutôt que d'exécuter une écriture sur un identifiant
 * inconnu (à charge de l'appelant d'en faire un 404 après le garde de
 * session), `{ renomme: true }` sinon.
 */
export async function renommerMediaBrouillon(
  db: DB,
  id: string,
  nomAffichage: string,
): Promise<{ renomme: true } | { renomme: false; motif: 'introuvable' }> {
  const existe = await existeMediaBrouillon(db, id);
  if (!existe) {
    return { renomme: false, motif: 'introuvable' };
  }
  await db.prepare(`update ${TABLE_MEDIAS} set nom_affichage = ?1 where id = ?2`).bind(nomAffichage, id).run();
  return { renomme: true };
}

/**
 * Décrit une image en brouillon (SC-07b) : écrit `description`, rangée
 * telle quelle — jamais rendue en HTML ici, ce magasin ne fait aucun rendu
 * (le service en page publiée, FR-039, est hors périmètre du ticket 07).
 * Même contrat total que `renommerMediaBrouillon` ci-dessus (refus
 * `'introuvable'` plutôt qu'une écriture sans effet).
 */
export async function decrireMediaBrouillon(
  db: DB,
  id: string,
  description: string,
): Promise<{ decrite: true } | { decrite: false; motif: 'introuvable' }> {
  const existe = await existeMediaBrouillon(db, id);
  if (!existe) {
    return { decrite: false, motif: 'introuvable' };
  }
  await db.prepare(`update ${TABLE_MEDIAS} set description = ?1 where id = ?2`).bind(description, id).run();
  return { decrite: true };
}

/** Une image avec ce qu'il faut au récapitulatif de l'écran Publier (change 011, ticket 11). */
export interface ImagePourRecapitulatif {
  readonly id: string;
  readonly nomAffichage: string;
  readonly description: string;
  readonly publiee: boolean;
  readonly descriptionPubliee: string | null;
  readonly vignette: string;
}

/** Toutes les images, avec leur état publié ; la décision (redécrite, effacée) est prise par `core/`. */
export async function listerImagesPourRecapitulatif(
  db: DB,
  statiques: AdressesStatiques = AUCUNE_ADRESSE_STATIQUE,
): Promise<ImagePourRecapitulatif[]> {
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(
      `select id, nom_origine, nom_affichage, description, publiee_le, description_publiee, length(octets) as octets_gardes
       from ${TABLE_MEDIAS} order by creee_le desc`,
    )
    .bind()
    .all();
  return (
    resultat.results as (LigneMediaListeBrute & {
      readonly publiee_le: number | null;
      readonly description_publiee: string | null;
    })[]
  ).map((ligne) => ({
    id: ligne.id,
    nomAffichage: ligne.nom_affichage ?? ligne.nom_origine,
    description: ligne.description ?? '',
    publiee: ligne.publiee_le !== null,
    descriptionPubliee: ligne.description_publiee,
    vignette: adresseVignette(ligne.id, ligne.octets_gardes, statiques),
  }));
}

/** Une image avec ce qu'il faut pour décider de son dépôt (change 011, ticket 15). */
export interface ImagePourDepot {
  readonly id: string;
  readonly nomOrigine: string;
  readonly format: FormatImageAdmis;
  readonly largeur: number;
  readonly hauteur: number;
  readonly description: string;
  readonly publiee: boolean;
  readonly empreinteDepot: string | null;
}

interface LigneImagePourDepotBrute {
  readonly id: string;
  readonly nom_origine: string;
  readonly format: string;
  readonly largeur: number;
  readonly hauteur: number;
  readonly description: string | null;
  readonly publiee_le: number | null;
  readonly empreinte_depot: string | null;
}

/** Toutes les images, sans leurs octets, avec leur état de dépôt. */
export async function listerImagesPourDepot(db: DB): Promise<ImagePourDepot[]> {
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(
      `select id, nom_origine, format, largeur, hauteur, description, publiee_le, empreinte_depot
       from ${TABLE_MEDIAS} order by creee_le desc`,
    )
    .bind()
    .all();
  return (resultat.results as LigneImagePourDepotBrute[]).map((ligne) => ({
    id: ligne.id,
    nomOrigine: ligne.nom_origine,
    format: ligne.format as FormatImageAdmis,
    largeur: ligne.largeur,
    hauteur: ligne.hauteur,
    description: ligne.description ?? '',
    publiee: ligne.publiee_le !== null,
    empreinteDepot: ligne.empreinte_depot,
  }));
}

/**
 * Vide les octets des images publiées que le site en service porte déjà (ADR-0020) : un BLOB de
 * longueur nulle, la colonne reste `NOT NULL`. Une image non empaquetée garde ses octets.
 */
export async function viderOctetsDesPubliees(db: DB, empaquetees: Iterable<string>): Promise<void> {
  await assurerTableMedias(db);
  const ids = [...empaquetees];
  if (ids.length === 0) return;
  await db
    .prepare(
      `update ${TABLE_MEDIAS} set octets = x'' where id in (select value from json_each(?1)) and publiee_le is not null and length(octets) > 0`,
    )
    .bind(JSON.stringify(ids))
    .run();
}

/** Ce que l'aperçu sait d'une image que la base possède : dimensions et description courante. */
export interface ImageDeLApercu {
  readonly largeur: number;
  readonly hauteur: number;
  readonly description: string;
}

interface LigneImageApercuBrute {
  readonly id: string;
  readonly largeur: number;
  readonly hauteur: number;
  readonly description: string | null;
}

/**
 * Lecture seule : les dimensions et la description courante des images
 * demandées (par identité), celles que la base ne possède pas sont omises.
 */
export async function lireImagesDeLApercu(db: DB, ids: readonly string[]): Promise<ReadonlyMap<string, ImageDeLApercu>> {
  const images = new Map<string, ImageDeLApercu>();
  if (ids.length === 0) return images;
  await assurerTableMedias(db);
  const resultat = await db
    .prepare(`select id, largeur, hauteur, description from ${TABLE_MEDIAS} where id in (select value from json_each(?1))`)
    .bind(JSON.stringify(ids))
    .all();
  for (const ligne of resultat.results as LigneImageApercuBrute[]) {
    images.set(ligne.id, { largeur: ligne.largeur, hauteur: ligne.hauteur, description: ligne.description ?? '' });
  }
  return images;
}
