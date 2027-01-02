/**
 * Les classes communes aux entrées du menu (`MenuRubriques.astro`) et au geste « Se déconnecter »
 * (`BoutonDeconnexion.astro`) : même gabarit, même infobulle quand la barre est repliée.
 */

/** Une entrée : icône et libellé, cible d'au moins 44 px au doigt, icône seule dans la barre repliée. */
export const CLASSES_ENTREE_MENU = [
  'group/rubrique relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm',
  'max-md:min-h-11 max-md:min-w-11',
  'in-data-[replie=true]:justify-center in-data-[replie=true]:px-2',
].join(' ');

/** L'apparence d'une entrée qui n'est pas l'écran courant. */
export const CLASSES_ENTREE_INACTIVE = 'text-muted-foreground';

/**
 * Libellé : texte normal quand déployé ; devient une infobulle en pur CSS (posée hors flux, révélée
 * au survol/focus) quand un ancêtre porte `data-replie="true"` — jamais le cas dans le tiroir, qui
 * n'a pas cet ancêtre (voir l'en-tête de `MenuRubriques.astro`).
 */
export const CLASSES_LIBELLE_MENU = [
  'truncate',
  'in-data-[replie=true]:pointer-events-none in-data-[replie=true]:absolute in-data-[replie=true]:left-full in-data-[replie=true]:top-1/2 in-data-[replie=true]:z-20 in-data-[replie=true]:ml-2 in-data-[replie=true]:-translate-y-1/2 in-data-[replie=true]:rounded-md in-data-[replie=true]:border in-data-[replie=true]:border-border in-data-[replie=true]:bg-popover in-data-[replie=true]:px-2 in-data-[replie=true]:py-1 in-data-[replie=true]:text-xs in-data-[replie=true]:whitespace-nowrap in-data-[replie=true]:text-popover-foreground in-data-[replie=true]:opacity-0 in-data-[replie=true]:shadow-raised in-data-[replie=true]:motion-safe:transition-opacity',
  'group-hover/rubrique:opacity-100 group-focus-visible/rubrique:opacity-100',
].join(' ');
