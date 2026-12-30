/**
 * Outil partagé des tests qui atteignent un seuil par origine (ADR-0028) : la
 * fenêtre du seuil est une heure d'horloge (`DUREE_FENETRE_MS`), et un test en
 * cours au passage de l'heure réelle voyait son compte repartir à zéro (#486, #494).
 */
import { vi } from 'vitest';
import { debutDeFenetre } from '../../src/core/frequence/regles.ts';

/**
 * À donner à `beforeEach`. L'horloge est reculée au début de l'heure en cours,
 * d'un décalage constant : le temps s'écoule à sa vitesse réelle, les délais
 * mesurés restent vrais. Le worker testé partage cette horloge (même isolat).
 * Rend le retrait du décalage, que Vitest joue après le test.
 */
export function placerAuDebutDUneHeure(): () => void {
  const horlogeReelle = Date.now.bind(Date);
  const depart = horlogeReelle();
  const decalage = debutDeFenetre(depart) - depart;
  const espion = vi.spyOn(Date, 'now').mockImplementation(() => horlogeReelle() + decalage);
  return () => {
    espion.mockRestore();
  };
}
