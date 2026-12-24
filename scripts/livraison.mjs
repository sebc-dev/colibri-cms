#!/usr/bin/env node
/**
 * Outil de livraison — enveloppe mince (ADR-0034). La logique décidable vit
 * sous src/platform/instance/ ; ici, seuls les accès fichiers, reçus en
 * paramètre. Le geste `controler <dépôt>` ne fait aucune écriture.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync as lireSync, rmSync, writeFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EMAIL_FORME } from '../src/core/reglages/coordonnees.ts';
import { controlerLeDepot, controlerLesAnciennesVersions, controlerLesFichiersVersionnes, controlerLHistorique, decouperLHistorique, lireLeFluxDesAnciennesVersions } from '../src/platform/instance/controle.ts';
import { IDENTITE_DE_LIVRAISON, choisirLesImages, decider, identiteDeLaFiche, jugerLaTeteDeLOrigine, lireLeNomDeVersion, neutraliserPourUnMessage, specificationsDExclusion } from '../src/platform/instance/depot-du-client.ts';
import { NOM_DU_WORKER } from '../src/platform/instance/plateforme-de-livraison.ts';
import { ENTREES_DECLAREES, composerLInventaire } from '../src/platform/instance/inventaire.ts';
import { lireLeFichierDInstance } from '../src/platform/instance/fichier-d-instance.ts';
import { creerLaBase, messageDeCommandeIntrouvable, semerLaPremiereAdresse } from '../src/platform/instance/plateforme-de-livraison.ts';

/**
 * @param {string} depot chemin du dépôt contrôlé
 * @param {Record<string, (...args: string[]) => unknown>} acces accès fichiers reçus en paramètre (seul « lire » est utilisé)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function controler(depot, acces, sortie, proscrits = []) {
  const lire = acces.lire;
  if (typeof lire !== 'function') throw new TypeError('accès fichiers : « lire » manquant');
  const refus = await controlerLeDepot(depot, lire);
  // Fichiers versionnés : listés par l'accès « lister » (git ls-files), lus un à un ; aucune écriture.
  const fichiersCourants = [];
  if (typeof acces.lister === 'function') {
    const fichiers = fichiersCourants;
    for (const chemin of await acces.lister(depot)) {
      try {
        fichiers.push({ chemin, texte: String(await lire(`${depot}/${chemin}`, 'utf8')) });
      } catch (e) {
        // Seuls ENOENT (suivi mais supprimé) et EISDIR (sous-module, répertoire) n'ont rien à contrôler ;
        // tout autre échec est un refus : un fichier non lu ne doit pas passer pour propre.
        if (e?.code === 'ENOENT' || e?.code === 'EISDIR') continue;
        refus.push({ champ: chemin, motif: `illisible : le fichier n’a pas pu être contrôlé (${e?.code ?? 'erreur inconnue'})` });
      }
    }
    refus.push(...controlerLesFichiersVersionnes(fichiers, proscrits));
  } else {
    refus.push({ champ: 'fichiers versionnés', motif: 'non contrôlés' });
  }
  // Historique (toutes branches) : lu seulement si des identifiants sont désignés ; illisible = refus.
  const designes = proscrits.some((p) => p.trim() !== '');
  if (typeof acces.historique !== 'function') {
    if (designes) refus.push({ champ: 'historique', motif: 'non contrôlé' });
  } else if (designes) {
    let enregistrements = null;
    try {
      enregistrements = await acces.historique(depot);
    } catch {
      refus.push({ champ: 'historique', motif: 'illisible : l’historique du dépôt n’a pas pu être contrôlé' });
    }
    if (enregistrements !== null) refus.push(...controlerLHistorique(enregistrements, proscrits));
  }
  // Anciennes versions (toutes branches) : toujours lues, avec ou sans identifiant désigné ; illisible = refus.
  if (typeof acces.anciennesVersions !== 'function') {
    refus.push({ champ: 'anciennes versions', motif: 'non contrôlées' });
  } else {
    let versions = null;
    try {
      versions = await acces.anciennesVersions(depot);
    } catch {
      refus.push({ champ: 'anciennes versions', motif: 'illisibles : les anciennes versions des fichiers n’ont pas pu être contrôlées' });
    }
    if (versions !== null) {
      const courants = new Set(fichiersCourants.map((f) => `${f.chemin}\0${f.texte}`));
      const aJuger = versions.filter((v) => !courants.has(`${v.chemin}\0${v.texte}`));
      refus.push(...controlerLesAnciennesVersions(aJuger, proscrits));
    }
  }
  for (const r of refus) sortie?.error(`${r.champ} : ${r.motif}`);
  if (refus.length === 0) sortie?.log('Le fichier d’instance est prêt.');
  return { code: refus.length === 0 ? 0 : 1, refus };
}

/**
 * Geste `base <dépôt>` : crée la base `colibri` dans le compte du fichier d'instance.
 * @param {string} depot
 * @param {{ lire: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces « lire » et « executer » (commande, args, env)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function base(depot, acces, sortie) {
  const { lire, executer } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function') {
    throw new TypeError('accès : « lire » et « executer » requis');
  }
  const r = await creerLaBase(depot, lire, executer);
  (r.code === 0 ? sortie?.log : sortie?.error)?.(r.message);
  return r;
}

/**
 * Geste `semer <dépôt> <adresse>` : inscrit la première adresse autorisée, une seule fois.
 * @param {string} depot
 * @param {string} adresse
 * @param {{ lire: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function semer(depot, adresse, acces, sortie) {
  const { lire, executer } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function') {
    throw new TypeError('accès : « lire » et « executer » requis');
  }
  const r = await semerLaPremiereAdresse(depot, adresse, lire, executer);
  (r.code === 0 ? sortie?.log : sortie?.error)?.(r.message);
  return r;
}

/** Lit une sortie JSON de commande : liste de noms, ou `null` si la lecture est illisible. */
function nomsDe(stdout, cles) {
  let brut;
  try {
    brut = JSON.parse(stdout);
  } catch {
    return null;
  }
  if (brut && typeof brut === 'object' && !Array.isArray(brut) && brut.success === false) return null;
  const liste = Array.isArray(brut) ? brut : Array.isArray(brut?.result) ? brut.result : null;
  if (liste === null) return null;
  const noms = [];
  for (const item of liste) {
    if (typeof item === 'string') noms.push(item);
    else if (item && typeof item === 'object') {
      let trouve = false;
      for (const cle of cles) {
        const v = cle.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), item);
        if (typeof v === 'string') {
          noms.push(v);
          trouve = true;
          break;
        }
      }
      if (!trouve) return null;
    }
  }
  return noms;
}

/** Horaires (cron) d'une réponse de la plateforme ; `null` si la forme n'est pas reconnue. */
function horairesDe(resultat) {
  let brut;
  try {
    brut = JSON.parse(resultat.stdout);
  } catch {
    return null;
  }
  if (typeof brut !== 'object' || brut === null || brut.success !== true) return null;
  const horaires = brut.result?.schedules;
  if (!Array.isArray(horaires)) return null;
  const crons = [];
  for (const h of horaires) {
    if (typeof h !== 'object' || h === null || typeof h.cron !== 'string' || h.cron === '') return null;
    crons.push(h.cron);
  }
  return crons;
}

/**
 * Geste `inventaire <dépôt> <adresse du client>` : relève les noms (jamais les valeurs) et écrit
 * un fichier daté. L'adresse est celle du client sur le compte de la plateforme : elle seule
 * permet de le reconnaître parmi les membres, que la plateforme rend par leur adresse.
 * @param {string} depot
 * @param {string} adresseDuClient
 * @param {{ lire?: import('../src/platform/instance/plateforme-de-livraison.ts').Lecteur, executer?: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur, interroger?: (chemin: string) => Promise<{ code: number, stdout: string, stderr: string }>, ecrire?: (chemin: string, contenu: string) => Promise<void>, maintenant?: () => Date }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 * @param {string} [dossierDeSortie] dossier du fichier écrit (par `principal` : celui de `--sortie`, jugé hors de tout dépôt)
 */
export async function inventaire(depot, adresseDuClient, acces, sortie, dossierDeSortie = depot) {
  const { lire, executer, ecrire } = acces;
  if (typeof lire !== 'function' || typeof executer !== 'function' || typeof ecrire !== 'function') {
    throw new TypeError('accès : « lire », « executer » et « ecrire » requis');
  }
  const clientDuCompte = String(adresseDuClient ?? '').trim();
  if (!EMAIL_FORME.test(clientDuCompte)) {
    sortie?.error("L'adresse du client n'est pas bien formée ; l'inventaire n'a pas été écrit.");
    return { code: 1 };
  }
  const jour = (acces.maintenant?.() ?? new Date()).toISOString().slice(0, 10);
  let valeurs;
  try {
    valeurs = lireLeFichierDInstance(String(await lire(`${depot}/instance.json`, 'utf8')));
  } catch (erreur) {
    sortie?.error(erreur instanceof Error ? erreur.message : String(erreur));
    return { code: 1 };
  }
  const { compteCloudflare, depotDePublication } = valeurs;
  if (!depotDePublication) {
    sortie?.error('instance.json : le champ depotDePublication est manquant.');
    return { code: 1 };
  }
  if (!compteCloudflare) {
    sortie?.error('instance.json : le champ compteCloudflare est manquant.');
    return { code: 1 };
  }
  const cle = globalThis.process.env.CLOUDFLARE_API_TOKEN;
  if (!cle) {
    sortie?.error("La clé d'accès CLOUDFLARE_API_TOKEN n'est pas fournie ; l'inventaire n'a pas été écrit.");
    return { code: 1 };
  }
  if (typeof acces.interroger !== 'function') throw new TypeError('accès : « interroger » requis');
  // wrangler et gh se lancent sans la clé (la composition de l'environnement la retire toujours) : seule la lecture des membres l'emploie.
  const env = { CLOUDFLARE_ACCOUNT_ID: compteCloudflare };
  const secrets = await executer('wrangler', ['secret', 'list', '--format', 'json'], env);
  const bases = await executer('wrangler', ['d1', 'list', '--json'], env);
  const membres = await acces.interroger(`/accounts/${compteCloudflare}/members`);
  const horaires = await acces.interroger(`/accounts/${compteCloudflare}/workers/scripts/${NOM_DU_WORKER}/schedules`);
  const collaborateurs = await executer('gh', ['api', `repos/${depotDePublication}/collaborators`], {});
  const lectures = [
    ['secrets posés', secrets, ['name'], 'wrangler'],
    ['bases', bases, ['name'], 'wrangler'],
    ['membres du compte', membres, ['user.email', 'login'], 'interroger'],
    ['collaborateurs du dépôt', collaborateurs, ['login'], 'gh'],
  ];
  const lecturesBrutes = [...lectures, ['déclencheur hebdomadaire', horaires, [], 'interroger']];
  // Une commande introuvable se nomme avant toute lecture de code : ce n'est pas un refus d'accès.
  for (const [, resultat, , commande] of lecturesBrutes) {
    if (resultat.introuvable === true) {
      sortie?.error(`${messageDeCommandeIntrouvable(commande)} L'inventaire n'a pas été écrit.`);
      return { code: 1 };
    }
  }
  const listes = [];
  for (const [nom, resultat, cles] of lectures) {
    const liste = resultat.code !== 0 ? null : nomsDe(resultat.stdout, cles);
    if (liste === null) {
      sortie?.error(
        `La lecture « ${nom} » a échoué ou est illisible ; vérifier la connexion ou la clé d'accès. L'inventaire n'a pas été écrit.`,
      );
      return { code: 1 };
    }
    listes.push(liste);
  }
  const nomsHoraires = horairesDe(horaires);
  if (horaires.code !== 0 || nomsHoraires === null) {
    sortie?.error(
      "La lecture « déclencheur hebdomadaire » a échoué ou est illisible ; vérifier la connexion ou la clé d'accès. L'inventaire n'a pas été écrit.",
    );
    return { code: 1 };
  }
  const [nomsSecrets, nomsBases, nomsMembres, nomsCollaborateurs] = listes;
  const client = String(depotDePublication).split('/')[0];
  const texte = composerLInventaire(
    ENTREES_DECLAREES,
    {
      secretsPoses: nomsSecrets,
      base: nomsBases.includes('colibri') ? 'colibri' : null,
      declencheur: nomsHoraires,
      domaine: valeurs.domain,
      client,
      clientDuCompte,
      membresDuCompte: nomsMembres,
      collaborateursDuDepot: nomsCollaborateurs,
      liaisons: ENTREES_DECLAREES.filter((e) => e.lieu.startsWith('liaison')).map((e) => e.nom),
    },
    jour,
  );
  const chemin = `${dossierDeSortie}/inventaire-${jour}.md`;
  await ecrire(chemin, texte);
  sortie?.log(`Inventaire écrit : ${chemin}`);
  return { code: 0, chemin };
}

/**
 * Geste `depot <dépôt> --version <étiquette> [--instance <fichier>]` : prépare, en local seulement
 * (rien n'est poussé), le clone du dépôt du client depuis une version du produit. Lancé depuis un
 * clone du produit (`produit`). Tout est composé dans des dossiers temporaires et vérifié AVANT
 * la première écriture dans le dépôt : un refus le laisse intact. Sur un dépôt déjà préparé,
 * le contenu du site et la branche des images ne sont pas touchés.
 * @param {string} cible clone local du dépôt du client
 * @param {{ version: string, instance?: string, pagesDeDepart?: string, produit?: string }} options
 *   `pagesDeDepart` : dossier de pages qui remplace `content/pages/` au premier remplissage (recette)
 * @param {{ executer: import('../src/platform/instance/plateforme-de-livraison.ts').Executeur }} acces
 * @param {{ log: (m: string) => void, error: (m: string) => void }} [sortie]
 */
export async function preparerLeDepot(cible, options, acces, sortie) {
  const { executer } = acces;
  if (typeof executer !== 'function') throw new TypeError('accès : « executer » requis');
  const produit = resolve(options.produit ?? '.');
  const refuser = (message) => {
    sortie?.error(message);
    return { code: 1 };
  };
  const git = (dossier, args) => executer('git', ['-C', dossier, ...args], {});
  const succes = async (dossier, args) => (await git(dossier, args)).code === 0;

  // 1. Le fichier d'instance désigné, par la lecture de la construction, avant toute autre chose.
  //    Sans fichier désigné, c'est celui du dépôt qui est gardé (voir 2bis).
  let texteInstance = null;
  const lireCommeLaConstruction = (texte) => {
    try {
      lireLeFichierDInstance(texte);
      return null;
    } catch (erreur) {
      return refuser(`${erreur instanceof Error ? erreur.message : String(erreur)} Le dépôt n'a pas été modifié.`);
    }
  };
  if (options.instance !== undefined) {
    try {
      texteInstance = lireSync(options.instance, 'utf8');
    } catch {
      return refuser(`${options.instance} : le fichier d'instance est illisible ; le dépôt n'a pas été modifié.`);
    }
    const refus = lireCommeLaConstruction(texteInstance);
    if (refus) return refus;
  }

  // 2. La version et le dépôt.
  if (!(await succes(produit, ['rev-parse', '--verify', '--quiet', `${options.version}^{commit}`]))) {
    return refuser(`La version « ${options.version} » est introuvable dans le produit ; le dépôt n'a pas été modifié.`);
  }
  if (!existsSync(join(cible, '.git')) || !(await succes(cible, ['rev-parse', '--git-dir']))) {
    return refuser(`${cible} n'est pas un clone git ; le dépôt n'a pas été modifié.`);
  }
  const etat = await git(cible, ['status', '--porcelain', '--ignored=no']);
  if (etat.code !== 0 || etat.stdout.trim() !== '') {
    const chemins = etat.stdout.split('\n').filter(Boolean).map((l) => l.slice(3)).join(', ');
    return refuser(`${cible} porte des modifications non enregistrées : ${chemins} ; le dépôt n'a pas été modifié.`);
  }
  const aDejaUnCommit = await succes(cible, ['rev-parse', '--verify', '--quiet', 'HEAD']);
  let brancheDesImagesPosee =
    (await succes(cible, ['rev-parse', '--verify', '--quiet', 'refs/heads/media'])) ||
    (await succes(cible, ['rev-parse', '--verify', '--quiet', 'refs/remotes/origin/media']));
  if (!brancheDesImagesPosee && (await succes(cible, ['remote', 'get-url', 'origin']))) {
    const distante = await git(cible, ['ls-remote', '--exit-code', '--heads', 'origin', 'media']);
    if (distante.code === 0) brancheDesImagesPosee = true;
    else if (distante.code !== 2) {
      return refuser(`La branche des images n'a pas pu être cherchée sur l'origine : ${distante.stderr.trim()} ; le dépôt n'a pas été modifié.`);
    }
  }
  const decision = decider({ aDejaUnCommit, brancheDesImagesPosee });

  // 2bis. Sans fichier désigné : celui que le dépôt enregistre (HEAD:instance.json), relu comme la construction.
  if (texteInstance === null) {
    if (!aDejaUnCommit) {
      return refuser("Aucun fichier d'instance n'est désigné et le dépôt est vide : désignez le fichier d'instance avec --instance ; le dépôt n'a pas été modifié.");
    }
    const enregistre = await git(cible, ['show', 'HEAD:instance.json']);
    if (enregistre.code !== 0) {
      return refuser("Aucun fichier d'instance n'est désigné et le dépôt n'en porte pas : désignez le fichier d'instance avec --instance ; le dépôt n'a pas été modifié.");
    }
    texteInstance = enregistre.stdout;
    const refus = lireCommeLaConstruction(texteInstance);
    if (refus) return refus;
  }

  // 2quater. Un dépôt déjà préparé qui a une origine : le clone doit porter la tête de main de l'origine.
  //    L'interrogation ne reçoit pas la clé d'accès (voir `acces.executer`) ; l'outil ne pousse jamais.
  if (aDejaUnCommit && (await succes(cible, ['remote', 'get-url', 'origin']))) {
    const tete = await git(cible, ['rev-parse', 'HEAD']);
    const distante = await git(cible, ['ls-remote', '--heads', 'origin', 'main']);
    const jugement = distante.code === 0 ? jugerLaTeteDeLOrigine(distante.stdout, tete.stdout.trim()) : null;
    if (jugement === null) {
      return refuser(`Le dépôt du client n'a pas pu être interrogé (${neutraliserPourUnMessage(distante.stderr.trim())}) : le clone n'est pas tenu pour à jour ; le dépôt n'a pas été modifié.`);
    }
    if (jugement.etat === 'en-retard') {
      return refuser("Le clone n'est pas à jour : il ne porte pas le même dernier enregistrement que le dépôt du client ; le dépôt n'a pas été modifié.");
    }
  }

  // 2ter. La version en place (HEAD:VERSION) doit être une ascendante de la version désignée ; avant toute écriture.
  let avertissementDeVersion = null;
  if (aDejaUnCommit) {
    const enPlaceBrut = await git(cible, ['show', 'HEAD:VERSION']);
    if (enPlaceBrut.code !== 0) {
      avertissementDeVersion = "La version en place n'était pas connue : le dépôt ne portait aucun nom de version.";
    } else {
      const enPlace = lireLeNomDeVersion(enPlaceBrut.stdout);
      if (enPlace === null) {
        return refuser(`Le nom de version que le dépôt porte (« ${neutraliserPourUnMessage(enPlaceBrut.stdout.trim())} ») n'a pas la forme d'une étiquette ; le dépôt n'a pas été modifié.`);
      }
      if (enPlace !== options.version) {
        const connue = await git(produit, ['rev-parse', '--verify', '--quiet', `${enPlace}^{commit}`]);
        if (connue.code !== 0) {
          return refuser(`La version « ${enPlace} » que le dépôt porte est inconnue du produit ; le dépôt n'a pas été modifié.`);
        }
        const designee = await git(produit, ['rev-parse', '--verify', '--quiet', `${options.version}^{commit}`]);
        const suite = await git(produit, ['merge-base', '--is-ancestor', connue.stdout.trim(), designee.stdout.trim()]);
        if (suite.code !== 0) {
          return refuser(`La version « ${options.version} » n'est pas une suite de la version « ${enPlace} » que le dépôt porte ; le dépôt n'a pas été modifié.`);
        }
      }
    }
  }

  // « node:os » n'existe pas dans workerd, où les tests chargent ce module : il n'est chargé qu'ici.
  const { tmpdir } = await import('node:os');
  const temporaire = mkdtempSync(join(tmpdir(), 'depot-du-client-'));
  try {
    // 3. La version, extraite à l'écart, sans les exclusions.
    const arbre = join(temporaire, 'arbre');
    mkdirSync(arbre);
    const extraction = await executer(
      'sh',
      ['-c', 'p="$1"; v="$2"; d="$3"; shift 3; git -C "$p" archive --format=tar -o "$d.tar" "$v" -- . "$@" && tar -x -f "$d.tar" -C "$d"', 'sh', produit, options.version, arbre, ...specificationsDExclusion()],
      {},
    );
    if (extraction.code !== 0) return refuser(`L'extraction de la version « ${options.version} » a échoué ; le dépôt n'a pas été modifié.`);

    // 4. Le contenu : de départ sur un dépôt vide, sinon celui du dépôt, tel quel.
    if (decision.contenu === 'garder') {
      rmSync(join(arbre, 'content'), { recursive: true, force: true });
      const reprise = await executer(
        'sh',
        ['-c', 'git -C "$1" archive --format=tar -o "$2.reprise.tar" HEAD content && tar -x -f "$2.reprise.tar" -C "$2"', 'sh', cible, arbre],
        {},
      );
      if (reprise.code !== 0) return refuser('Le contenu du dépôt n’a pas pu être repris ; le dépôt n’a pas été modifié.');
    } else if (options.pagesDeDepart) {
      rmSync(join(arbre, 'content/pages'), { recursive: true, force: true });
      cpSync(options.pagesDeDepart, join(arbre, 'content/pages'), { recursive: true });
    }
    writeFileSync(join(arbre, 'instance.json'), texteInstance);
    writeFileSync(join(arbre, 'VERSION'), `${options.version}\n`);
    // La procédure de reconstruction, lue dans la version désignée, posée à la racine comme VERSION ; absente de la
    // version, rien n'est posé (l'arbre étant recomposé, un fichier déjà porté par le dépôt est retiré).
    const procedure = await git(produit, ['show', `${options.version}:docs/RECONSTRUIRE.md`]);
    if (procedure.code === 0) writeFileSync(join(arbre, 'RECONSTRUIRE.md'), procedure.stdout);
    if (avertissementDeVersion !== null) sortie?.log(avertissementDeVersion);

    // 5. Les images que le contenu de départ désigne, vérifiées avant d'écrire.
    let images = null;
    if (decision.images === 'amorcer') {
      const dossierDesFiches = join(arbre, 'content/medias');
      const identites = existsSync(dossierDesFiches)
        ? readdirSync(dossierDesFiches)
            .filter((nom) => nom.endsWith('.json'))
            .map((nom) => identiteDeLaFiche(lireSync(join(dossierDesFiches, nom), 'utf8')))
            .filter((id) => id !== null)
        : [];
      const source = [];
      for (const reference of ['refs/remotes/origin/media', 'refs/heads/media']) {
        if (await succes(produit, ['rev-parse', '--verify', '--quiet', reference])) {
          source.push(reference);
          break;
        }
      }
      if (source.length === 0 && identites.length > 0) {
        return refuser('Aucune branche media dans le produit pour reprendre les images de départ ; le dépôt n’a pas été modifié.');
      }
      let retenues = [];
      if (source.length > 0) {
        const liste = await git(produit, ['ls-tree', '-r', '--name-only', source[0], '--', 'medias/']);
        const choix = choisirLesImages(identites, liste.stdout.split('\n').filter(Boolean));
        if (choix.manquantes.length > 0) {
          return refuser(`Images de départ introuvables dans le produit : ${choix.manquantes.join(', ')} ; le dépôt n'a pas été modifié.`);
        }
        retenues = choix.retenues;
      }
      const octets = join(temporaire, 'octets');
      mkdirSync(octets);
      if (retenues.length > 0) {
        const tire = await executer(
          'sh',
          ['-c', 'p="$1"; r="$2"; d="$3"; shift 3; git -C "$p" archive --format=tar -o "$d.tar" "$r" -- "$@" && tar -x -f "$d.tar" -C "$d"', 'sh', produit, source[0], octets, ...retenues],
          {},
        );
        if (tire.code !== 0) return refuser('Les images de départ n’ont pas pu être reprises ; le dépôt n’a pas été modifié.');
      }
      images = octets;
    }

    // 6. Écriture : tout est prêt, le dépôt reçoit l'arbre composé.
    // L'identité neutre l'emporte sur le poste, le clone et l'environnement déjà posé.
    // La signature rattacherait l'enregistrement à l'intégrateur : elle est refusée (--no-gpg-sign).
    const identite = {
      GIT_AUTHOR_NAME: IDENTITE_DE_LIVRAISON.nom,
      GIT_AUTHOR_EMAIL: IDENTITE_DE_LIVRAISON.adresse,
      GIT_COMMITTER_NAME: IDENTITE_DE_LIVRAISON.nom,
      GIT_COMMITTER_EMAIL: IDENTITE_DE_LIVRAISON.adresse,
    };
    for (const entree of readdirSync(cible)) if (entree !== '.git') rmSync(join(cible, entree), { recursive: true, force: true });
    for (const entree of readdirSync(arbre)) cpSync(join(arbre, entree), join(cible, entree), { recursive: true });
    const ajout = await git(cible, ['add', '--all']);
    if (ajout.code !== 0) return refuser(`git add a échoué dans ${cible}.`);
    const commit = (dossier, message, ...en) => executer('git', ['-C', dossier, 'commit', '--no-gpg-sign', '--quiet', ...en, '-m', message], identite);
    if (await succes(cible, ['diff', '--cached', '--quiet'])) {
      sortie?.log(`${cible} est déjà préparé depuis ${options.version} : rien à enregistrer.`);
    } else {
      const fait = await commit(cible, `livraison : ColibriCMS ${options.version}, ${decision.contenu === 'depart' ? 'contenu de départ' : 'contenu du site gardé'}`);
      if (fait.code !== 0) return refuser(`git commit a échoué dans ${cible} : ${fait.stderr.trim()}`);
      sortie?.log(`${cible} : ColibriCMS ${options.version}, fichier d'instance posé.`);
    }

    // 7. La branche des images, amorcée une seule fois.
    if (images !== null) {
      const arbreDesImages = join(temporaire, 'branche-media');
      const ajoutee = await git(cible, ['worktree', 'add', '--quiet', '--orphan', '-b', 'media', arbreDesImages]);
      if (ajoutee.code !== 0) return refuser(`La branche des images n'a pas pu être créée : ${ajoutee.stderr.trim()}`);
      const avecImages = existsSync(join(images, 'medias'));
      if (avecImages) cpSync(join(images, 'medias'), join(arbreDesImages, 'medias'), { recursive: true });
      const ajoutImages = await git(arbreDesImages, ['add', '--all']);
      if (ajoutImages.code !== 0) {
        await git(cible, ['worktree', 'remove', '--force', arbreDesImages]);
        await git(cible, ['branch', '-D', 'media']);
        return refuser(`Les images de départ n'ont pas pu être ajoutées à la branche des images : ${ajoutImages.stderr.trim()}. Le commit principal est fait ; rejouer la même commande amorcera la branche des images.`);
      }
      const posee = await commit(arbreDesImages, 'livraison : images de départ', ...(avecImages ? [] : ['--allow-empty']));
      await git(cible, ['worktree', 'remove', '--force', arbreDesImages]);
      if (posee.code !== 0) return refuser(`git commit a échoué sur la branche des images : ${posee.stderr.trim()}`);
      sortie?.log('Branche des images posée avec les images du contenu de départ.');
    }
    sortie?.log(`À envoyer : git -C ${cible} push -u origin HEAD:main${images !== null ? ' puis git push origin media' : ''}`);
    return { code: 0 };
  } finally {
    rmSync(temporaire, { recursive: true, force: true });
  }
}

/** Lit `--version` et `--instance` du geste `depot` ; null (message écrit) si les arguments sont invalides. */
function lireLesOptionsDuDepot(argv, sortie) {
  const [, cible, ...reste] = argv;
  const valeur = (nom) => {
    const i = reste.indexOf(nom);
    const v = i === -1 ? undefined : reste[i + 1];
    return v === undefined || v.startsWith('--') ? undefined : v;
  };
  const version = valeur('--version');
  const instance = valeur('--instance');
  if (!cible || cible.startsWith('--') || !version || (reste.includes('--instance') && instance === undefined)) {
    sortie.error("usage : livraison.mjs depot <dépôt> --version <étiquette> [--instance <fichier>] (--instance attend un fichier ; il est facultatif sur un dépôt déjà préparé)");
    return null;
  }
  return { cible, version, instance };
}

/**
 * Lit `--proscrire a,b,…` du geste `controler` ; rend null (message écrit) si les arguments sont invalides.
 * @param {string[]} argv
 * @param {{ error: (m: string) => void }} sortie
 * @returns {string[] | null}
 */
function lireLesProscrits(argv, sortie) {
  const usage = 'usage : livraison.mjs controler <dépôt> [--proscrire a,b,…]';
  const [, depot, ...reste] = argv;
  if (depot.startsWith('--') || reste.some((j) => j.startsWith('--') && j !== '--proscrire')) {
    sortie.error(usage);
    return null;
  }
  const position = reste.indexOf('--proscrire');
  if (position === -1) return [];
  const valeur = reste[position + 1];
  const liste = valeur === undefined || valeur.startsWith('--') ? [] : valeur.split(',').map((p) => p.trim()).filter((p) => p !== '');
  if (liste.length === 0) {
    sortie.error('--proscrire attend une liste non vide : --proscrire a,b,…');
    return null;
  }
  return liste;
}

/**
 * Point d'entrée en ligne de commande : `controler <dépôt>`, `base <dépôt>`, `semer <dépôt> <adresse>`
 * ou `inventaire <dépôt> <adresse du client> --sortie <dossier>`.
 * @param {string[]} argv
 * @param {Record<string, (...args: string[]) => unknown>} acces accès fichiers reçus en paramètre (seul « lire » est utilisé)
 * @param {{ log: (m: string) => void, error: (m: string) => void }} sortie
 */
export async function principal(argv, acces, sortie) {
  const [geste, depot, adresse] = argv;
  if (geste === 'semer') {
    if (!depot || adresse === undefined) {
      sortie.error('usage : livraison.mjs semer <dépôt> <adresse>');
      return 2;
    }
    return (await semer(depot, adresse, acces, sortie)).code;
  }
  if (geste === 'inventaire') {
    const position = argv.indexOf('--sortie');
    const dossier = position === -1 ? undefined : argv[position + 1];
    if (!depot || adresse === undefined || dossier === undefined || dossier === '' || dossier.startsWith('--')) {
      sortie.error('usage : livraison.mjs inventaire <dépôt> <adresse du client> --sortie <dossier>');
      return 2;
    }
    // L'emplacement est jugé avant toute lecture vers la plateforme : une seule question à git,
    // le dossier passé en argument distinct (jamais interpolé dans une commande de shell).
    if (typeof acces.executer !== 'function') {
      throw new TypeError('accès : « executer » requis');
    }
    const question = await acces.executer('git', ['-C', dossier, 'rev-parse', '--is-inside-work-tree'], { LC_ALL: 'C' });
    if (question.introuvable === true) {
      sortie.error(`${messageDeCommandeIntrouvable('git')} L'inventaire n'a pas été écrit.`);
      return 1;
    }
    if (question.code === 0 && String(question.stdout).trim() === 'true') {
      sortie.error(
        `L'emplacement « ${dossier} » est dans un dépôt versionné : l'inventaire porte des adresses et ne doit pas y être rangé. Désigner un dossier hors de tout dépôt ; l'inventaire n'a pas été écrit.`,
      );
      return 1;
    }
    if (/No such file or directory|not a directory|cannot change to/i.test(String(question.stderr ?? ''))) {
      sortie.error(`L'emplacement « ${dossier} » n'existe pas (aucun dossier n'est créé) ; l'inventaire n'a pas été écrit.`);
      return 1;
    }
    const erreurDeGit = String(question.stderr ?? '');
    if (question.code === 0 || !/not a git repository/i.test(erreurDeGit)) {
      const premièreLigneDuStderr = erreurDeGit.trim().split('\n')[0];
      sortie.error(
        `Impossible de vérifier que l'emplacement « ${dossier} » est hors de tout dépôt versionné (git : ${premièreLigneDuStderr || 'réponse inattendue'}) ; l'inventaire n'a pas été écrit.`,
      );
      return 1;
    }
    return (await inventaire(depot, adresse, acces, sortie, dossier)).code;
  }
  if (geste === 'depot') {
    const options = lireLesOptionsDuDepot(argv, sortie);
    if (options === null) return 2;
    return (await preparerLeDepot(options.cible, options, acces, sortie)).code;
  }
  if ((geste !== 'controler' && geste !== 'base') || !depot) {
    sortie.error('usage : livraison.mjs controler|base|semer|inventaire|depot <dépôt> [adresse | --proscrire a,b,…]');
    return 2;
  }
  if (geste === 'base') return (await base(depot, acces, sortie)).code;
  const proscrits = lireLesProscrits(argv, sortie);
  if (proscrits === null) return 2;
  return (await controler(depot, acces, sortie, proscrits)).code;
}

/** Fichiers versionnés du dépôt contrôlé (`git ls-files`), sans rien modifier. */
async function listerLesVersionnes(depot) {
  const r = await lancerCommande('git', ['-C', depot, 'ls-files', '-z'], {});
  if (r.code !== 0) throw new Error('git ls-files a échoué dans le dépôt contrôlé');
  return r.stdout.split('\0').filter((c) => c !== '');
}

/**
 * Versions de tous les fichiers de toutes les branches : `git rev-list --all --objects` puis
 * `git cat-file --batch` en flux. Un contenu distinct n'est rendu qu'une fois, avec un chemin qui le porte ;
 * objets de remplacement ignorés ; aucune écriture. Tout échec lève.
 */
async function lireLesAnciennesVersions(depot) {
  const { spawn } = await import('node:child_process');
  const env = { GIT_NO_REPLACE_OBJECTS: '1' };
  const liste = await lancerCommande('git', ['-C', depot, '--no-replace-objects', 'rev-list', '--all', '--objects'], env);
  if (liste.code !== 0) throw new Error('git rev-list a échoué dans le dépôt contrôlé');
  const chemins = new Map();
  for (const ligne of liste.stdout.split('\n')) {
    const espace = ligne.indexOf(' ');
    if (espace > 0 && !chemins.has(ligne.slice(0, espace))) chemins.set(ligne.slice(0, espace), ligne.slice(espace + 1));
  }
  if (chemins.size === 0) return [];
  const ordre = [...chemins.keys()];
  const morceaux = [];
  await new Promise((resolver, rejeter) => {
    const enfant = spawn('git', ['-C', depot, '--no-replace-objects', 'cat-file', '--batch'], { env: environnementDeLaCommande(globalThis.process.env, env) });
    enfant.stdout.on('data', (morceau) => morceaux.push(new Uint8Array(morceau)));
    enfant.on('error', rejeter);
    enfant.on('close', (code) => {
      if (code !== 0) rejeter(new Error('git cat-file a échoué dans le dépôt contrôlé'));
      else resolver(undefined);
    });
    enfant.stdin.on('error', () => undefined);
    enfant.stdin.end(`${ordre.join('\n')}\n`);
  });
  const lu = lireLeFluxDesAnciennesVersions(morceaux, ordre.map((sha) => chemins.get(sha)));
  if (lu.refus.length > 0) throw new Error('git cat-file a échoué dans le dépôt contrôlé');
  return lu.versions;
}

/**
 * Enregistrements de toutes les branches (`git log --all`), champs bruts : ni .mailmap ni objets de
 * remplacement. Un dépôt sans enregistrement rend une liste vide ; tout autre échec lève.
 */
async function lireLHistorique(depot) {
  const env = { GIT_NO_REPLACE_OBJECTS: '1' };
  const vide = await lancerCommande('git', ['-C', depot, 'rev-parse', '--is-inside-work-tree'], env);
  if (vide.code !== 0) throw new Error('git rev-parse a échoué dans le dépôt contrôlé');
  const tetes = await lancerCommande('git', ['-C', depot, 'for-each-ref', '--count=1', '--format=%(refname)'], env);
  if (tetes.code !== 0) throw new Error('git for-each-ref a échoué dans le dépôt contrôlé');
  if (tetes.stdout.trim() === '') {
    const tete = await lancerCommande('git', ['-C', depot, 'rev-parse', '--verify', '-q', 'HEAD'], env);
    if (tete.code !== 0) return [];
  }
  const r = await lancerCommande('git', ['-C', depot, '--no-replace-objects', 'log', '--all', '--no-mailmap', '-z', '--format=%h%x00%an%x00%ae%x00%cn%x00%ce%x00%B'], env);
  if (r.code !== 0) throw new Error('git log a échoué dans le dépôt contrôlé');
  const lu = decouperLHistorique(r.stdout);
  if (lu.refus.length > 0) throw new Error('git log a produit une sortie incomplète dans le dépôt contrôlé');
  return lu.enregistrements;
}

/** Racine du clone du produit, déduite de l'emplacement de l'outil (`<racine>/scripts/livraison.mjs`). */
export function racineDuProduit(urlDuModule) {
  return dirname(dirname(fileURLToPath(urlDuModule)));
}

/** wrangler se lance par le binaire installé avec le produit ; les autres commandes restent cherchées dans le PATH. */
export function cheminDeLaCommande(commande, racine) {
  return commande === 'wrangler' ? join(racine, 'node_modules', '.bin', 'wrangler') : commande;
}

/** Une commande qui n'a pas pu être lancée : seule l'absence du binaire (ENOENT) la dit introuvable. */
export function sortieDUnEchecDeLancement(e, stdout) {
  return { code: 1, stdout, stderr: String(e?.message), introuvable: e?.code === 'ENOENT' };
}

/**
 * Environnement d'une commande lancée par l'outil : celui du poste, puis celui de l'appelant, sans les
 * valeurs `undefined`, puis sans la clé d'accès de la personne qui livre — aucune commande ne la reçoit.
 */
export function environnementDeLaCommande(poste, appelant) {
  const environnement = { ...poste, ...appelant };
  for (const [nom, valeur] of Object.entries(environnement)) if (valeur === undefined) delete environnement[nom];
  delete environnement.CLOUDFLARE_API_TOKEN;
  return environnement;
}

/** Exécute une commande avec l'environnement courant surchargé par `env`. */
async function lancerCommande(commande, args, env) {
  const { spawn } = await import('node:child_process');
  const aLancer = cheminDeLaCommande(commande, racineDuProduit(import.meta.url));
  return new Promise((resolve) => {
    const enfant = spawn(aLancer, args, { env: environnementDeLaCommande(globalThis.process.env, env) });
    let stdout = '';
    let stderr = '';
    enfant.stdout.on('data', (d) => (stdout += d));
    enfant.stderr.on('data', (d) => (stderr += d));
    enfant.on('error', (e) => resolve(sortieDUnEchecDeLancement(e, stdout)));
    enfant.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

/** Lecture HTTP de l'API de la plateforme depuis ce processus : la clé n'est ni argument ni environnement d'une commande. */
export async function interroger(chemin) {
  try {
    const reponse = await globalThis.fetch(`https://api.cloudflare.com/client/v4${chemin}`, {
      headers: { Authorization: `Bearer ${globalThis.process.env.CLOUDFLARE_API_TOKEN ?? ''}` },
    });
    return { code: reponse.ok ? 0 : 1, stdout: await reponse.text(), stderr: reponse.ok ? '' : `HTTP ${reponse.status}` };
  } catch {
    return { code: 1, stdout: '', stderr: 'lecture impossible' };
  }
}

// `globalThis.*` : eslint.config.js ne déclare les globales Node que pour les `.ts`.
const lancement = globalThis.process.argv[1];
if (lancement && import.meta.url === pathToFileURL(lancement).href) {
  globalThis.process.exitCode = await principal(
    globalThis.process.argv.slice(2),
    { lire: (chemin, enc) => readFile(chemin, enc), lister: listerLesVersionnes, historique: lireLHistorique, anciennesVersions: lireLesAnciennesVersions, executer: lancerCommande, interroger, ecrire: (c, t) => writeFile(c, t, { encoding: 'utf8', mode: 0o600 }) },
    globalThis.console,
  );
}
