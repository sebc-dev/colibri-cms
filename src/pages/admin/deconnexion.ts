/**
 * La déconnexion (change 032, ticket 01) : ferme la session de ce navigateur et renvoie vers l'écran
 * de connexion, à l'identique avec, sans ou après session.
 * Aucune écriture en GET : seul POST est exporté. Une demande venue d'un autre site est refusée par
 * le contrôle d'origine d'Astro, et le cookie `SameSite=Strict` ne l'accompagnerait pas (ADR-0011).
 * Le module du garde est importé (ADR-0007, I6), sans `verifierSession` : il repousserait l'échéance
 * d'une session qu'on ferme, et la route ne montre rien.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { enteteCookieSessionEffacee, fermerSession } from '../../platform/session/index.ts';

export const POST: APIRoute = async ({ request, redirect }) => {
  // D'abord la base : si elle échoue, le cookie reste et le geste peut être refait.
  await fermerSession(env.DB, request);

  const reponse = redirect('/admin/connexion', 303);
  reponse.headers.append('Set-Cookie', enteteCookieSessionEffacee());
  return reponse;
};
