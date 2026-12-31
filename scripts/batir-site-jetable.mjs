#!/usr/bin/env node
/**
 * Bâtit le site public depuis un contenu JETABLE, sans toucher à `content/`
 * (ticket 04 de 011-apercu-et-publication ; outil repris par les tickets 05
 * et 06). Le contenu de démonstration ne porte ni `<`, `>`, `&`, guillemets,
 * ni réseau vide : les tests statiques les apportent par la fixture
 * versionnée `tests/static/fixtures/site-jetable/content/`.
 *
 * Le produit empaquette `content/` à chemin figé (`import.meta.glob`,
 * `src/platform/contenu/`) : on ne le paramètre pas. Ce script copie donc
 * l'arbre de travail COURANT — code non commité compris, à la différence du
 * site factice de recette qui part d'un `git worktree` au HEAD — vers
 * `.wrangler/site-jetable/arbre/`, y remplace `content/` par la fixture, y
 * lance `astro build`, puis copie la sortie statique vers
 * `.wrangler/site-jetable/client/`, que les tests lisent.
 *
 * Tous les chemins partent du répertoire courant : le script marche aussi
 * depuis le bac à sable de la mutation (`stryker.conf.json`, `buildCommand`).
 * `.wrangler/` est déjà ignoré par git, par eslint et par la collecte de
 * vitest. Ni `dist/` ni `.wrangler/test-worker/` de la racine ne sont
 * touchés : la construction se fait dans la copie, dont les `node_modules`
 * se résolvent par remontée de répertoires (aucun lien symbolique).
 *
 * Idempotent : `.wrangler/site-jetable/` est vidé à chaque passe. Une
 * construction échouée sort en code non nul.
 *
 * Cinq autres constructions suivent, chacune dans son répertoire
 * `.wrangler/` vidé à chaque passe :
 * - `site-jetable-images/` (fixture `site-jetable-images/`, avec ses octets
 *   copiés en `medias/`, ticket 06) : attendue en SUCCÈS, sortie copiée vers
 *   `client/` ;
 * - `site-jetable-image-irreductible/` (change 014, ticket 03, SC-03a) : images
 *   que `sharp` ne sait pas réduire (PNG tronqué, WebP animé, en-tête au-delà
 *   de la limite de pixels). Attendue en SUCCÈS, mais consignée dans
 *   `resultat.json` (code, sortie, pages produites) et sortie copiée vers
 *   `client/` : c'est le test qui juge ;
 * - `site-jetable-image-manquante/` (ticket 06) : attendue en ÉCHEC (image
 *   posée sans octets, SC-06f) ;
 * - `site-jetable-formulaire-inconnu/` et
 *   `site-jetable-formulaire-sans-coordonnee/` (change 012, ticket 04) :
 *   attendues en ÉCHEC (formulaire introuvable, SC-04a ; formulaire sans
 *   e-mail ni téléphone obligatoire, SC-04b).
 * Enfin, `depot-du-client/` (change 020, ticket 06) : le geste `depot` de
 * `scripts/livraison.mjs` est joué pour de vrai, avec git, depuis un produit
 * jetable (copie commitée et étiquetée de l'arbre courant) vers des clones
 * vides ou déjà préparés ; une construction réelle suit chaque dépôt préparé.
 * Tout est consigné dans `depot-du-client/resultat.json`, que le test juge.
 *
 * Et `livraison-au-poste/` (issue #496) : ce que `scripts/livraison.mjs` branche
 * sur le vrai poste, le disque interrogé par ses gestes et le lanceur en flux,
 * joué sur un dossier temporaire hors de tout dépôt ; tout est consigné dans
 * `livraison-au-poste/resultat.json`, que le test juge.
 *
 * Une construction attendue en échec ne fait jamais échouer le script : le
 * code, la sortie et les pages produites vont dans `resultat.json`, que le
 * test juge.
 *
 * `globalThis.process` / `globalThis.console` plutôt que les identifiants
 * nus : `eslint.config.js` ne déclare les globales Node que pour `**\/*.ts`
 * (même raison que `scripts/preparer-worker-de-test.mjs`).
 */
import { spawnSync } from 'node:child_process';
import { accessSync, chmodSync, constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { ecrireEnEntier, lancerEnFlux } from './livraison.mjs';

const RACINE = globalThis.process.cwd();

/**
 * Ce dont `astro build` a besoin, hors `content/` (remplacé par la fixture).
 * `migrations/` : des magasins de `src/platform/` en importent le DDL (`?raw`).
 */
const A_COPIER = [
  'src',
  'migrations',
  'astro.config.ts',
  'instance.json',
  'tsconfig.json',
  'wrangler.astro.jsonc',
  'wrangler.jsonc',
  'package.json',
];
const A_COPIER_SI_PRESENTS = ['public'];

function echouer(message) {
  globalThis.console.error(`✘ site jetable : ${message}`);
  globalThis.process.exit(1);
}

/**
 * Comparateur de chaînes par unités de code : l'ordre de `.sort()` sans argument, rendu explicite. Pas de
 * `localeCompare` : il suit la langue du poste, alors que le relevé du banc doit être le même partout.
 */
function parUniteDeCode(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/**
 * Prépare `<dossier>/arbre/` : copie de l'arbre courant dont `content/` est
 * remplacé par `<fixture>/content` et, si la fixture en porte, `medias/` par
 * `<fixture>/medias`. Le dossier est vidé d'abord : une passe échouée ne
 * laisse aucune sortie périmée aux tests.
 */
function preparerArbre(fixture, dossier, avecMedias = false) {
  const contenu = resolve(fixture, 'content');
  const arbre = resolve(dossier, 'arbre');
  rmSync(dossier, { recursive: true, force: true });
  if (!existsSync(contenu)) echouer(`fixture absente : ${contenu}`);
  mkdirSync(arbre, { recursive: true });
  for (const chemin of A_COPIER) {
    if (!existsSync(resolve(RACINE, chemin))) echouer(`${chemin} absent du répertoire courant (${RACINE}).`);
    cpSync(resolve(RACINE, chemin), resolve(arbre, chemin), { recursive: true });
  }
  for (const chemin of A_COPIER_SI_PRESENTS) {
    if (existsSync(resolve(RACINE, chemin))) {
      cpSync(resolve(RACINE, chemin), resolve(arbre, chemin), { recursive: true });
    }
  }
  cpSync(contenu, resolve(arbre, 'content'), { recursive: true });
  if (avecMedias) {
    const medias = resolve(fixture, 'medias');
    if (!existsSync(medias)) echouer(`octets de la fixture absents : ${medias}`);
    cpSync(medias, resolve(arbre, 'medias'), { recursive: true });
  }
  return arbre;
}

/**
 * `astro` résolu depuis la copie, par remontée de répertoires — comme le fera
 * la construction elle-même. Pas de `RACINE/node_modules` en dur : la
 * mutation lance la construction dans son bac à sable (sous `.stryker-tmp/`)
 * AVANT d'y lier `node_modules` ; seuls ceux de la racine du dépôt, plus
 * haut, sont alors atteignables.
 */
function resoudreAstro(arbre) {
  try {
    const manifeste = createRequire(resolve(arbre, 'package.json')).resolve('astro/package.json');
    return resolve(dirname(manifeste), 'bin/astro.mjs');
  } catch (erreur) {
    return echouer(`astro introuvable depuis ${arbre} — lancer \`npm ci\` d'abord (${erreur.message}).`);
  }
}

/** Construction attendue en succès : sort en code non nul si elle échoue. */
function batir(arbre, client) {
  const astro = resoudreAstro(arbre);
  const resultat = spawnSync(globalThis.process.execPath, [astro, 'build'], { cwd: arbre, stdio: 'inherit' });
  if (resultat.error) echouer(`astro build n'a pas pu être lancé : ${resultat.error.message}`);
  if (resultat.status !== 0) echouer(`astro build a échoué (code ${resultat.status ?? resultat.signal}).`);
  const sortie = resolve(arbre, 'dist/client');
  if (!existsSync(sortie)) echouer(`astro build n'a produit aucun ${sortie}.`);
  cpSync(sortie, client, { recursive: true });
}

/**
 * Les pages HTML qu'une construction a laissées dans `dist/client/`, hors la
 * page 404 du gabarit, qu'Astro produit avant d'atteindre les pages du site.
 */
function pagesProduites(arbre) {
  const client = resolve(arbre, 'dist/client');
  if (!existsSync(client)) return [];
  return readdirSync(client, { recursive: true })
    .map(String)
    .filter((chemin) => chemin.endsWith('.html') && chemin !== '404.html');
}

/** Construction dont le test juge l'issue : comme `batirEnEchec`, et la sortie statique, si elle existe, est copiée vers `<dossier>/client/`. */
function batirEtConsigner(arbre, dossier) {
  batirEnEchec(arbre, dossier);
  const sortie = resolve(arbre, 'dist/client');
  if (existsSync(sortie)) cpSync(sortie, resolve(dossier, 'client'), { recursive: true });
}

/** Construction attendue en échec : consigne le code, la sortie et les pages produites, sans jamais échouer. */
function batirEnEchec(arbre, dossier) {
  const astro = resoudreAstro(arbre);
  const resultat = spawnSync(globalThis.process.execPath, [astro, 'build'], {
    cwd: arbre,
    encoding: 'utf8',
    stdio: 'pipe',
  });
  const sortie = `${resultat.stdout ?? ''}${resultat.stderr ?? ''}${resultat.error ? String(resultat.error.message) : ''}`;
  writeFileSync(
    resolve(dossier, 'resultat.json'),
    JSON.stringify({ code: resultat.status, sortie, pagesProduites: pagesProduites(arbre) }),
  );
}

const JETABLE = resolve(RACINE, '.wrangler/site-jetable');
batir(
  preparerArbre(resolve(RACINE, 'tests/static/fixtures/site-jetable'), JETABLE),
  resolve(JETABLE, 'client'),
);
globalThis.console.log(`✔ site jetable bâti dans ${resolve(JETABLE, 'client')}`);

const AVEC_IMAGES = resolve(RACINE, '.wrangler/site-jetable-images');
batir(
  preparerArbre(resolve(RACINE, 'tests/static/fixtures/site-jetable-images'), AVEC_IMAGES, true),
  resolve(AVEC_IMAGES, 'client'),
);
globalThis.console.log(`✔ site jetable à images bâti dans ${resolve(AVEC_IMAGES, 'client')}`);

const IRREDUCTIBLE = resolve(RACINE, '.wrangler/site-jetable-image-irreductible');
batirEtConsigner(
  preparerArbre(resolve(RACINE, 'tests/static/fixtures/site-jetable-image-irreductible'), IRREDUCTIBLE, true),
  IRREDUCTIBLE,
);
globalThis.console.log(`✔ construction à images irréductibles consignée dans ${resolve(IRREDUCTIBLE, 'resultat.json')}`);

const IMAGE_MANQUANTE = resolve(RACINE, '.wrangler/site-jetable-image-manquante');
batirEnEchec(
  preparerArbre(resolve(RACINE, 'tests/static/fixtures/site-jetable-image-manquante'), IMAGE_MANQUANTE),
  IMAGE_MANQUANTE,
);
globalThis.console.log(`✔ construction à image manquante consignée dans ${resolve(IMAGE_MANQUANTE, 'resultat.json')}`);

for (const cas of ['formulaire-inconnu', 'formulaire-sans-coordonnee']) {
  const dossier = resolve(RACINE, `.wrangler/site-jetable-${cas}`);
  batirEnEchec(preparerArbre(resolve(RACINE, `tests/static/fixtures/site-jetable-${cas}`), dossier), dossier);
  globalThis.console.log(`✔ construction « ${cas} » consignée dans ${resolve(dossier, 'resultat.json')}`);
}

// --- Change 024, ticket 01 : la commande de reconstruction, jouée pour de vrai depuis un clone. ---

/** Dossier des reconstructions du banc : un sous-dossier par fixture, `depot/` (le dépôt du client), `clone/` (où la commande se joue). */
const RECONSTRUCTION = resolve(RACINE, '.wrangler/reconstruction');

/** Ce qui désigne un compte ou une clé de la plateforme ou du dépôt : retiré de l'environnement de la commande. */
const VARIABLES_DE_COMPTE = /^(CLOUDFLARE_|CF_|WRANGLER_|COLIBRI_|GITHUB_|GH_)/;

function gitReconstruction(dossier, args) {
  const r = spawnSync('git', ['-C', dossier, '-c', 'user.name=Banc', '-c', 'user.email=banc@colibri.invalid', ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
  if (r.status !== 0) echouer(`git ${args.join(' ')} a échoué dans ${dossier} : ${r.stderr}`);
}

/**
 * Compose le dépôt d'un client depuis une fixture : le code de l'arbre courant, le contenu de la fixture,
 * et une branche `media` qui porte ses octets (ou aucun, si la fixture n'en a pas).
 */
function composerLeDepotDuClient(fixture, depot) {
  mkdirSync(depot, { recursive: true });
  gitReconstruction(depot, ['init', '--quiet', '--initial-branch=main']);
  for (const chemin of [...A_COPIER, 'scripts', '.gitignore']) {
    if (existsSync(resolve(RACINE, chemin))) cpSync(resolve(RACINE, chemin), resolve(depot, chemin), { recursive: true });
  }
  cpSync(resolve(fixture, 'content'), resolve(depot, 'content'), { recursive: true });
  gitReconstruction(depot, ['add', '--all']);
  gitReconstruction(depot, ['commit', '--quiet', '-m', 'dépôt du client']);
  const arbreMedia = resolve(depot, '..', 'depot-media');
  gitReconstruction(depot, ['worktree', 'add', '--quiet', '--orphan', '-b', 'media', arbreMedia]);
  if (existsSync(resolve(fixture, 'medias'))) cpSync(resolve(fixture, 'medias'), resolve(arbreMedia, 'medias'), { recursive: true });
  gitReconstruction(arbreMedia, ['add', '--all']);
  gitReconstruction(arbreMedia, ['commit', '--quiet', '--allow-empty', '-m', 'images du client']);
  gitReconstruction(depot, ['worktree', 'remove', '--force', arbreMedia]);
}

/** Les fichiers d'un dossier, chemins relatifs avec `/`, ou `null` si le dossier n'existe pas. */
function fichiersDe(dossier) {
  if (!existsSync(dossier)) return null;
  return readdirSync(dossier, { recursive: true })
    .map(String)
    .filter((chemin) => statSync(resolve(dossier, chemin)).isFile())
    .map((chemin) => chemin.replaceAll('\\', '/'))
    .sort(parUniteDeCode);
}

/** Joue `npm run reconstruire` dans `clone`, sans compte ni clé, avec un profil vide posé dans `dossier`. */
function jouerLaReconstruction(clone, dossier, reglagesPoses = '') {
  const profilVide = resolve(dossier, 'profil-vide');
  mkdirSync(resolve(profilVide, 'cache-npm'), { recursive: true });
  // Module préchargé : il relève, dans le processus de `astro build`, les réglages de Node reçus.
  const releve = resolve(dossier, 'reglages-recus.txt');
  const sonde = resolve(dossier, 'sonde-reglages.cjs');
  writeFileSync(
    sonde,
    `if (process.argv.some((a) => /astro/.test(a))) require('node:fs').appendFileSync(${JSON.stringify(releve)}, (process.env.NODE_OPTIONS ?? '') + '\\n');\n`,
  );
  const environnement = {
    ...Object.fromEntries(Object.entries(globalThis.process.env).filter(([nom]) => !VARIABLES_DE_COMPTE.test(nom))),
    NODE_OPTIONS: `${reglagesPoses} --require=${sonde}`.trim(),
    HOME: profilVide,
    XDG_CONFIG_HOME: profilVide,
    XDG_DATA_HOME: profilVide,
    XDG_CACHE_HOME: profilVide,
    USERPROFILE: profilVide,
    npm_config_cache: resolve(profilVide, 'cache-npm'),
  };
  const resultat = spawnSync('npm', ['run', 'reconstruire'], { cwd: clone, encoding: 'utf8', stdio: 'pipe', env: environnement });
  const sortie = `${resultat.stdout ?? ''}${resultat.stderr ?? ''}${resultat.error ? String(resultat.error.message) : ''}`;
  const lignes = existsSync(releve) ? readFileSync(releve, 'utf8').trim().split('\n') : [];
  return {
    code: resultat.status,
    sortie,
    fichiers: fichiersDe(resolve(clone, 'site-reconstruit')),
    reglagesNode: { poses: reglagesPoses, recus: lignes.at(-1) ?? null },
  };
}

/**
 * Joue `npm run reconstruire` dans un clone du dépôt du client, sans compte ni clé dans l'environnement,
 * et consigne le code, la sortie et les fichiers du dossier produit dans `resultat.json`. Ne fait jamais
 * échouer le script : c'est le test qui juge. `avecAncienSite` pose d'abord le dossier d'une passe précédente.
 */
function reconstruireDepuis(nomFixture, avecAncienSite = false, reglagesPoses = '') {
  const dossier = resolve(RECONSTRUCTION, nomFixture);
  const depot = resolve(dossier, 'depot');
  const clone = resolve(dossier, 'clone');
  rmSync(dossier, { recursive: true, force: true });
  composerLeDepotDuClient(resolve(RACINE, 'tests/static/fixtures', nomFixture), depot);
  const clonage = spawnSync('git', ['clone', '--quiet', depot, clone], { encoding: 'utf8', stdio: 'pipe' });
  if (clonage.status !== 0) echouer(`git clone a échoué : ${clonage.stderr}`);
  if (avecAncienSite) {
    mkdirSync(resolve(clone, 'site-reconstruit'), { recursive: true });
    writeFileSync(resolve(clone, 'site-reconstruit/ancien.html'), '<p>passe précédente</p>');
  }
  writeFileSync(resolve(dossier, 'resultat.json'), JSON.stringify(jouerLaReconstruction(clone, dossier, reglagesPoses)));
  globalThis.console.log(`✔ reconstruction « ${nomFixture} » consignée dans ${resolve(dossier, 'resultat.json')}`);
}

reconstruireDepuis('site-jetable');
reconstruireDepuis('site-jetable-images', false, '--max-old-space-size=2048');
reconstruireDepuis('site-jetable-image-manquante', true);

// --- Change 020, ticket 06 : le geste `depot` de l'outil de livraison, joué pour de vrai. ---

const DEPOT_DU_CLIENT = resolve(RACINE, '.wrangler/depot-du-client');
const ETIQUETTE = 'v-jetable';
const ETIQUETTE_SUIVANTE = 'v-jetable-2';
// Fichier du produit que la version suivante n'a plus, et fichier qu'elle ajoute.
const FICHIER_RETIRE = 'scripts/verif-connexion.sh';
const FICHIER_AJOUTE = 'scripts/version-suivante.txt';

function git(dossier, args, options = {}) {
  const r = spawnSync('git', ['-C', dossier, ...args], { encoding: 'utf8', stdio: 'pipe', ...options });
  if (options.tolerer !== true && r.status !== 0) echouer(`git ${args.join(' ')} a échoué dans ${dossier} : ${r.stderr}`);
  return r;
}

const IDENTITE = ['-c', 'user.name=Jetable', '-c', 'user.email=jetable@colibri.invalid'];

// Identité factice du poste de l'intégrateur : réglée dans le clone, au niveau du poste entier et
// dans l'environnement ; `depot` doit n'en laisser aucune trace dans l'historique.
// Composées ici (change 022, ticket 04) : le script du banc est déposé dans le dépôt préparé, et le contrôle
// d'instance y chercherait ces identifiants désignés s'ils y figuraient en clair.
const POSTE = { nom: ['Integrateur', 'Factice'].join(' '), adresse: ['integrateur-factice', 'poste.colibri.test'].join('@') };
const REGLAGE_DU_POSTE = resolve(DEPOT_DU_CLIENT, 'poste.gitconfig');
const ENVIRONNEMENT_DU_POSTE = {
  ...globalThis.process.env,
  GIT_CONFIG_GLOBAL: REGLAGE_DU_POSTE,
  GIT_AUTHOR_NAME: POSTE.nom,
  GIT_AUTHOR_EMAIL: POSTE.adresse,
  GIT_COMMITTER_NAME: POSTE.nom,
  GIT_COMMITTER_EMAIL: POSTE.adresse,
};

// Change 022, ticket 01 : la clé d'accès de la personne qui livre est fournie sur le poste simulé, pour
// chaque geste de l'outil. Valeur factice composée ici, pour que le contrôle des secrets ne la prenne
// pas pour une vraie clé. Les enregistrements du banc lui-même, eux, se font sans elle.
const CLE_FACTICE = ['cle', 'Banc', String(40 * 1000 + 22)].join('_');
const ENVIRONNEMENT_AVEC_CLE = { ...ENVIRONNEMENT_DU_POSTE, CLOUDFLARE_API_TOKEN: CLE_FACTICE };

/**
 * Automatisation locale posée dans un clone : un script `pre-commit` qui écrit, hors du dépôt, qu'il a
 * tourné et si la clé lui est parvenue. `core.hooksPath` est réglé dans le clone : le poste ne peut pas
 * la désactiver. Le relevé est le fichier `hook-releve.txt` du dossier qui contient le clone.
 */
function poserLAutomatisationLocale(clone) {
  const dossier = resolve(dirname(clone), 'automatisation');
  mkdirSync(dossier, { recursive: true });
  const releve = resolve(dirname(clone), 'hook-releve.txt');
  writeFileSync(
    resolve(dossier, 'pre-commit'),
    `#!/bin/sh\nif [ -n "$CLOUDFLARE_API_TOKEN" ]; then echo "cle=oui" >> '${releve}'; else echo "cle=non" >> '${releve}'; fi\nexit 0\n`,
    { mode: 0o755 },
  );
  git(clone, ['config', 'core.hooksPath', dossier]);
}

/** Ce que l'automatisation locale a relevé dans ce clone, ligne à ligne ; vide si elle n'a pas tourné. */
function releveDeLAutomatisation(clone) {
  const releve = resolve(dirname(clone), 'hook-releve.txt');
  return existsSync(releve) ? readFileSync(releve, 'utf8').split('\n').filter(Boolean) : [];
}

/** Auteur et personne qui a posé, de chaque enregistrement d'une branche. */
function personnesDe(depot, reference) {
  const r = git(depot, ['log', '--format=%an|%ae|%cn|%ce', reference], { tolerer: true });
  if (r.status !== 0) return null;
  return r.stdout
    .split('\n')
    .filter(Boolean)
    .map((ligne) => {
      const [auteurNom, auteurAdresse, poseurNom, poseurAdresse] = ligne.split('|');
      return { auteurNom, auteurAdresse, poseurNom, poseurAdresse };
    });
}

/** Le produit jetable : l'arbre courant (suivi ou non, hors ignoré), commité, étiqueté, avec sa branche `media`. */
function composerLeProduitJetable(produit) {
  mkdirSync(produit, { recursive: true });
  git(produit, ['init', '--quiet', '--initial-branch=main']);
  // L'arbre courant est listé à travers le dépôt encore vide du produit, pas à travers le
  // dépôt englobant : depuis un sous-dossier que celui-ci ignore (le bac à sable de Stryker,
  // `.stryker-tmp/sandbox-*`), `git -C RACINE ls-files` ne rend rien et le produit sortait
  // vide. Les `.gitignore` de l'arbre s'appliquent de la même façon dans les deux cas.
  const listes = spawnSync(
    'git',
    ['--git-dir', resolve(produit, '.git'), '--work-tree', RACINE, 'ls-files', '-o', '--exclude-standard', '-z'],
    { encoding: 'utf8' },
  );
  if (listes.status !== 0) echouer(`git ls-files a échoué : ${listes.stderr}`);
  for (const chemin of listes.stdout.split('\0').filter(Boolean)) {
    const source = resolve(RACINE, chemin);
    if (!existsSync(source) || !statSync(source).isFile()) continue;
    mkdirSync(dirname(resolve(produit, chemin)), { recursive: true });
    cpSync(source, resolve(produit, chemin));
  }
  git(produit, ['add', '--all']);
  git(produit, [...IDENTITE, 'commit', '--quiet', '-m', 'produit jetable']);
  git(produit, ['tag', ETIQUETTE]);
  // La branche `media` du produit : les octets des images publiées (`./medias`), hors variantes.
  const octets = resolve(RACINE, 'medias');
  const arbreMedia = resolve(produit, '..', 'produit-media');
  git(produit, ['worktree', 'add', '--quiet', '--orphan', '-b', 'media', arbreMedia]);
  if (existsSync(octets)) {
    mkdirSync(resolve(arbreMedia, 'medias'));
    for (const nom of readdirSync(octets)) {
      if (statSync(resolve(octets, nom)).isFile()) cpSync(resolve(octets, nom), resolve(arbreMedia, 'medias', nom));
    }
  }
  git(arbreMedia, ['add', '--all']);
  git(arbreMedia, [...IDENTITE, 'commit', '--quiet', '--allow-empty', '-m', 'images du produit jetable']);
  git(produit, ['worktree', 'remove', '--force', arbreMedia]);
}

/** La version suivante du produit jetable : un fichier retiré, un ajouté, le contenu de départ changé. */
function composerLaVersionSuivante(produit) {
  git(produit, ['rm', '--quiet', FICHIER_RETIRE]);
  writeFileSync(resolve(produit, FICHIER_AJOUTE), 'Fichier ajouté par la version suivante.\n');
  // La procédure de reconstruction change aussi d'une version à l'autre (change 024, ticket 03).
  const procedure = resolve(produit, 'docs/RECONSTRUIRE.md');
  writeFileSync(procedure, `${readFileSync(procedure, 'utf8')}\nLigne ajoutée par la version suivante.\n`);
  const page = resolve(produit, 'content/pages/accueil/page.json');
  writeFileSync(page, readFileSync(page, 'utf8').replace('"Accueil"', '"Accueil de la version suivante"'));
  git(produit, ['add', '--all']);
  git(produit, [...IDENTITE, 'commit', '--quiet', '-m', 'produit jetable, version suivante']);
  git(produit, ['tag', ETIQUETTE_SUIVANTE]);
}

function ecrireUneInstance(chemin, domaine, supplement = {}) {
  const base = JSON.parse(readFileSync(resolve(RACINE, 'instance.json'), 'utf8'));
  writeFileSync(
    chemin,
    JSON.stringify({ ...base, domain: domaine, senderAddress: `code@${domaine}`, ...supplement }, null, 2),
  );
}

/** Joue `depot` depuis le produit jetable ; consigne code et sorties. */
function jouerLeGeste(produit, cible, instance, version = ETIQUETTE) {
  const r = spawnSync(
    globalThis.process.execPath,
    [resolve(RACINE, 'scripts/livraison.mjs'), 'depot', cible, '--version', version, ...(instance === null ? [] : ['--instance', instance])],
    { cwd: produit, encoding: 'utf8', stdio: 'pipe', env: ENVIRONNEMENT_AVEC_CLE },
  );
  return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** L'identité de chaque fichier d'une référence (`chemin -> blob`), ou `null` si la référence n'existe pas. */
function empreintes(depot, reference) {
  const r = git(depot, ['ls-tree', '-r', reference], { tolerer: true });
  if (r.status !== 0) return null;
  return Object.fromEntries(
    r.stdout
      .split('\n')
      .filter(Boolean)
      .map((ligne) => {
        const [meta, chemin] = ligne.split('\t');
        return [chemin, meta.split(' ')[2]];
      }),
  );
}

function etatDuDepot(depot) {
  const sha = (reference) => {
    const r = git(depot, ['rev-parse', '--verify', '--quiet', reference], { tolerer: true });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  return {
    fichiers: empreintes(depot, 'HEAD'),
    images: empreintes(depot, 'media'),
    commitImages: sha('refs/heads/media'),
    contenu: sha('HEAD:content'),
    entreesALaRacine: readdirSync(depot).filter((nom) => nom !== '.git').sort(parUniteDeCode),
  };
}

/** Construit une copie du dépôt préparé, avec les octets de sa branche `media` ; consigne l'issue. */
function batirLeDepotPrepare(depot, dossier) {
  const arbre = resolve(dossier, 'arbre');
  rmSync(arbre, { recursive: true, force: true });
  mkdirSync(arbre, { recursive: true });
  for (const nom of readdirSync(depot)) {
    if (nom !== '.git') cpSync(resolve(depot, nom), resolve(arbre, nom), { recursive: true });
  }
  const images = empreintes(depot, 'media') ?? {};
  for (const chemin of Object.keys(images)) {
    const octets = spawnSync('git', ['-C', depot, 'show', `media:${chemin}`], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
    mkdirSync(dirname(resolve(arbre, chemin)), { recursive: true });
    writeFileSync(resolve(arbre, chemin), octets.stdout);
  }
  batirEnEchec(arbre, dossier);
  return JSON.parse(readFileSync(resolve(dossier, 'resultat.json'), 'utf8'));
}

function cloneVide(chemin) {
  mkdirSync(chemin, { recursive: true });
  git(chemin, ['init', '--quiet', '--initial-branch=main']);
  git(chemin, ['config', 'user.name', POSTE.nom]);
  git(chemin, ['config', 'user.email', POSTE.adresse]);
  poserLAutomatisationLocale(chemin);
}

rmSync(DEPOT_DU_CLIENT, { recursive: true, force: true });
mkdirSync(DEPOT_DU_CLIENT, { recursive: true });
writeFileSync(REGLAGE_DU_POSTE, `[user]\n\tname = ${POSTE.nom}\n\temail = ${POSTE.adresse}\n\tsigningkey = ${resolve(DEPOT_DU_CLIENT, 'cle-inexistante')}\n[commit]\n\tgpgsign = true\n[gpg]\n\tformat = ssh\n`);
const PRODUIT_JETABLE = resolve(DEPOT_DU_CLIENT, 'produit');
composerLeProduitJetable(PRODUIT_JETABLE);
composerLaVersionSuivante(PRODUIT_JETABLE);
const INSTANCES = resolve(DEPOT_DU_CLIENT, 'instances');
mkdirSync(INSTANCES, { recursive: true });
ecrireUneInstance(resolve(INSTANCES, 'a.json'), 'client-a.colibri.test');
// Le dépôt `b` reçoit un fichier d'instance prêt (change 022, ticket 04) : domaine non réservé, compte qui n'est
// pas celui d'exemple, expéditeur dans ce domaine. Valeurs composées ici.
ecrireUneInstance(resolve(INSTANCES, 'b.json'), ['client-b', 'banc-colibri', 'org'].join('.'), {
  depotDePublication: 'client-b/site',
  compteCloudflare: 'fedcba9876543210'.repeat(2),
});
ecrireUneInstance(resolve(INSTANCES, 'b2.json'), ['client-d', 'banc-colibri', 'org'].join('.'), {
  depotDePublication: 'client-d/site',
  compteCloudflare: '89abcdef01234567'.repeat(2),
});
ecrireUneInstance(resolve(INSTANCES, 'refusee.json'), 'client-c.colibri.test', { champInconnu: 'x' });

const consigne = { etiquette: ETIQUETTE, poste: POSTE, depots: {} };
for (const [nom, instance] of [['a', 'a.json'], ['b', 'b.json']]) {
  const dossier = resolve(DEPOT_DU_CLIENT, nom);
  const clone = resolve(dossier, 'depot');
  cloneVide(clone);
  const geste = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, instance));
  const etat = { ...etatDuDepot(clone), personnes: personnesDe(clone, 'HEAD'), personnesImages: personnesDe(clone, 'media'), automatisation: releveDeLAutomatisation(clone) };
  consigne.depots[nom] = { geste, ...etat, construction: batirLeDepotPrepare(clone, dossier) };
}

// Rejeu : le dépôt `a` a changé de contenu et de branche des images ; même version rejouée.
{
  const clone = resolve(DEPOT_DU_CLIENT, 'a/depot');
  const page = resolve(clone, 'content/pages/accueil/page.json');
  writeFileSync(page, readFileSync(page, 'utf8').replace('"Accueil"', '"Accueil modifié par la publication"'));
  writeFileSync(resolve(clone, 'content/publication.json'), '{"marque":"publie"}\n');
  git(clone, ['add', '--all']);
  git(clone, [...IDENTITE, 'commit', '--quiet', '-m', 'publication']);
  git(clone, ['worktree', 'add', '--quiet', resolve(DEPOT_DU_CLIENT, 'a/images'), 'media']);
  mkdirSync(resolve(DEPOT_DU_CLIENT, 'a/images/medias'), { recursive: true });
  writeFileSync(resolve(DEPOT_DU_CLIENT, 'a/images/medias/publiee.png'), 'octets');
  git(resolve(DEPOT_DU_CLIENT, 'a/images'), ['add', '--all']);
  git(resolve(DEPOT_DU_CLIENT, 'a/images'), [...IDENTITE, 'commit', '--quiet', '-m', 'publication des images']);
  git(clone, ['worktree', 'remove', '--force', resolve(DEPOT_DU_CLIENT, 'a/images')]);
  const avant = etatDuDepot(clone);
  const geste = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'a.json'));
  const apres = etatDuDepot(clone);
  const propre = git(clone, ['status', '--porcelain']).stdout.trim() === '';
  consigne.rejeu = { avant, geste, apres, propre };
}

// Refus : un fichier d'instance que la construction refuserait, sur un dépôt vide.
{
  const clone = resolve(DEPOT_DU_CLIENT, 'refuse/depot');
  cloneVide(clone);
  const geste = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'refusee.json'));
  const aUnCommit = git(clone, ['rev-parse', '--verify', '--quiet', 'HEAD'], { tolerer: true }).status === 0;
  const aUneBrancheMedia = git(clone, ['rev-parse', '--verify', '--quiet', 'refs/heads/media'], { tolerer: true }).status === 0;
  consigne.refus = { geste, aUnCommit, aUneBrancheMedia, entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git') };
}

// Change 023, ticket 01 : une instance en service reçoit une version plus récente par la préparation rejouée.
// Deux dépôts préparés avec la première étiquette ; le `a` reçoit une publication (contenu modifié, image sur la
// branche des images) ; la seconde étiquette est rejouée sur les deux ; le contrôle d'instance est joué ensuite
// en désignant des identifiants qui ne figurent pas dans le dépôt (valeurs composées ici).
{
  const proscritsAbsents = [['identifiant', 'montee', String(40 * 1000 + 23)].join('-'), ['absent', 'montee', 'colibri', 'test'].join('.')].join(',');
  const montee = {};
  for (const [nom, instance] of [['a', 'b.json'], ['b', 'b2.json']]) {
    const clone = resolve(DEPOT_DU_CLIENT, `montee-${nom}/depot`);
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, instance));
    if (nom === 'a') {
      const page = resolve(clone, 'content/pages/accueil/page.json');
      writeFileSync(page, readFileSync(page, 'utf8').replace('"Accueil"', '"Accueil modifié par la publication"'));
      writeFileSync(resolve(clone, 'content/publication.json'), '{"marque":"publie"}\n');
      git(clone, ['add', '--all']);
      git(clone, [...IDENTITE, 'commit', '--quiet', '-m', 'publication']);
      const images = resolve(DEPOT_DU_CLIENT, 'montee-a/images');
      git(clone, ['worktree', 'add', '--quiet', images, 'media']);
      mkdirSync(resolve(images, 'medias'), { recursive: true });
      writeFileSync(resolve(images, 'medias/publiee.png'), 'octets');
      git(images, ['add', '--all']);
      git(images, [...IDENTITE, 'commit', '--quiet', '-m', 'publication des images']);
      git(clone, ['worktree', 'remove', '--force', images]);
    }
    const avant = { ...etatDuDepot(clone), contenuOctets: Object.fromEntries(Object.keys(empreintes(clone, 'HEAD') ?? {}).filter((c) => c.startsWith('content/')).map((c) => [c, git(clone, ['show', `HEAD:${c}`]).stdout])) };
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, instance), ETIQUETTE_SUIVANTE);
    const apres = { ...etatDuDepot(clone), contenuOctets: Object.fromEntries(Object.keys(empreintes(clone, 'HEAD') ?? {}).filter((c) => c.startsWith('content/')).map((c) => [c, git(clone, ['show', `HEAD:${c}`]).stdout])) };
    montee[nom] = {
      avant,
      geste,
      apres,
      personnes: personnesDe(clone, 'HEAD')?.[0] ?? null,
      message: git(clone, ['log', '-1', '--format=%s', 'HEAD']).stdout.trim(),
      propre: git(clone, ['status', '--porcelain']).stdout.trim() === '',
      controle: jouerLeControle(clone, proscritsAbsents),
    };
  }
  consigne.montee = { etiquetteSuivante: ETIQUETTE_SUIVANTE, fichierRetire: FICHIER_RETIRE, fichierAjoute: FICHIER_AJOUTE, depots: montee };
}

// Change 023, ticket 02 : sans fichier d'instance désigné, la préparation garde celui du dépôt.
{
  const lireDuDepot = (clone) => git(clone, ['show', 'HEAD:instance.json'], { tolerer: true }).stdout;
  const etatComplet = (clone) => ({ ...etatDesReferences(clone), fichiers: empreintes(clone, 'HEAD'), entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git').sort(parUniteDeCode) });
  const garde = {};
  // a : dépôt préparé, publication, puis version suivante rejouée SANS fichier d'instance.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'garde-a/depot');
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    const avant = lireDuDepot(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    garde.gardee = {
      geste,
      avant,
      apres: lireDuDepot(clone),
      fichiers: empreintes(clone, 'HEAD'),
      message: git(clone, ['log', '-1', '--format=%s', 'HEAD']).stdout.trim(),
      propre: git(clone, ['status', '--porcelain']).stdout.trim() === '',
    };
  }
  // b : le fichier d'instance enregistré dans le dépôt serait refusé par la construction.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'garde-b/depot');
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    writeFileSync(resolve(clone, 'instance.json'), readFileSync(resolve(INSTANCES, 'refusee.json'), 'utf8'));
    git(clone, ['add', '--all']);
    git(clone, [...IDENTITE, 'commit', '--quiet', '-m', 'fichier d\'instance modifié à la main']);
    const avant = etatComplet(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    garde.refusee = { geste, avant, apres: etatComplet(clone), propre: git(clone, ['status', '--porcelain']).stdout.trim() === '' };
  }
  // c : dépôt vide, aucun fichier d'instance désigné.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'garde-c/depot');
    cloneVide(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null);
    garde.vide = {
      geste,
      aUnCommit: git(clone, ['rev-parse', '--verify', '--quiet', 'HEAD'], { tolerer: true }).status === 0,
      aUneBrancheMedia: git(clone, ['rev-parse', '--verify', '--quiet', 'refs/heads/media'], { tolerer: true }).status === 0,
      entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git'),
    };
  }
  consigne.garde = { etiquetteSuivante: ETIQUETTE_SUIVANTE, ...garde };
}

// Change 023, ticket 03 : le dépôt dit sa version (fichier VERSION) et la préparation refuse ce qui n'est pas une suite.
{
  const lireVersion = (clone) => git(clone, ['show', 'HEAD:VERSION'], { tolerer: true });
  const etatComplet = (clone) => ({ ...etatDesReferences(clone), fichiers: empreintes(clone, 'HEAD'), entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git').sort(parUniteDeCode) });
  const propre = (clone) => git(clone, ['status', '--porcelain']).stdout.trim() === '';
  const enregistrer = (clone, message) => {
    git(clone, ['add', '--all']);
    git(clone, [...IDENTITE, 'commit', '--quiet', '-m', message]);
  };
  const version = {};
  // vide puis rejeu : la première étiquette sur un dépôt vide, puis la suivante sur le dépôt préparé.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'version-a/depot');
    cloneVide(clone);
    const premier = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    const apresPremier = lireVersion(clone);
    const memeVersion = jouerLeGeste(PRODUIT_JETABLE, clone, null);
    const apresMeme = lireVersion(clone);
    const suivant = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    version.posee = {
      premier,
      apresPremier: apresPremier.status === 0 ? apresPremier.stdout : null,
      memeVersion,
      apresMeme: apresMeme.status === 0 ? apresMeme.stdout : null,
      suivant,
      apresSuivant: lireVersion(clone).stdout,
      propre: propre(clone),
    };
  }
  // antérieure : le dépôt porte la version suivante, la préparation est rejouée avec la première.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'version-b/depot');
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'), ETIQUETTE_SUIVANTE);
    const avant = etatComplet(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE);
    version.anterieure = { geste, avant, apres: etatComplet(clone), propre: propre(clone) };
  }
  // inconnue : le dépôt porte le nom d'une version que le clone du produit ne connaît pas.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'version-c/depot');
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    writeFileSync(resolve(clone, 'VERSION'), 'v-jamais-vue\n');
    enregistrer(clone, 'version inconnue du produit');
    const avant = etatComplet(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    version.inconnue = { geste, avant, apres: etatComplet(clone), propre: propre(clone) };
  }
  // sans nom : dépôt préparé dont le fichier VERSION a disparu.
  {
    const clone = resolve(DEPOT_DU_CLIENT, 'version-d/depot');
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    // Tant que la préparation ne pose pas de nom de version, il n'y a rien à retirer : le scénario se joue quand même.
    if (git(clone, ['rm', '--quiet', 'VERSION'], { tolerer: true }).status === 0) enregistrer(clone, 'dépôt sans nom de version');
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    const apres = lireVersion(clone);
    version.sansNom = {
      geste,
      apresVersion: apres.status === 0 ? apres.stdout : null,
      message: git(clone, ['log', '-1', '--format=%s', 'HEAD']).stdout.trim(),
      propre: propre(clone),
    };
  }
  consigne.version = { etiquette: ETIQUETTE, etiquetteSuivante: ETIQUETTE_SUIVANTE, ...version };
}

// Contrôle de l'historique (change 021, ticket 06) : le geste `controler --proscrire` est joué pour de vrai.
// Un enregistrement de la SEULE branche des images porte l'identité du poste ; un `.mailmap` (non suivi)
// la renomme en identité neutre : le contrôle doit juger ce qui est enregistré, pas ce que git affiche.
function jouerLeControle(depot, proscrits) {
  const r = spawnSync(globalThis.process.execPath, [resolve(RACINE, 'scripts/livraison.mjs'), 'controler', depot, '--proscrire', proscrits], {
    encoding: 'utf8',
    stdio: 'pipe',
    env: ENVIRONNEMENT_AVEC_CLE,
  });
  return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
function etatDesReferences(depot) {
  return {
    references: git(depot, ['for-each-ref', '--format=%(refname) %(objectname)']).stdout,
    statut: git(depot, ['status', '--porcelain', '--ignored']).stdout,
    nombre: git(depot, ['rev-list', '--all', '--count']).stdout.trim(),
  };
}
{
  const proscrits = `${POSTE.nom},${POSTE.adresse}`;
  const neutre = resolve(DEPOT_DU_CLIENT, 'b/depot');
  const personneNeutre = personnesDe(neutre, 'HEAD')?.[0];
  const NEUTRE = { nom: personneNeutre?.auteurNom ?? '', adresse: personneNeutre?.auteurAdresse ?? '' };
  const avantNeutre = etatDesReferences(neutre);
  const controleNeutre = jouerLeControle(neutre, proscrits);
  const apresNeutre = etatDesReferences(neutre);

  const clone = resolve(DEPOT_DU_CLIENT, 'historique/depot');
  cloneVide(clone);
  jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
  const images = resolve(DEPOT_DU_CLIENT, 'historique/images');
  git(clone, ['worktree', 'add', '--quiet', images, 'media']);
  mkdirSync(resolve(images, 'medias'), { recursive: true });
  writeFileSync(resolve(images, 'medias/posee.png'), 'octets');
  git(images, ['add', '--all']);
  git(images, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'images'], { env: ENVIRONNEMENT_DU_POSTE });
  git(clone, ['worktree', 'remove', '--force', images]);
  writeFileSync(resolve(clone, '.mailmap'), `${NEUTRE.nom} <${NEUTRE.adresse}> <${POSTE.adresse}>\n${NEUTRE.nom} <${NEUTRE.adresse}> ${POSTE.nom} <${POSTE.adresse}>\n`);
  const affiche = git(clone, ['log', '--all', '--format=%aN|%aE']).stdout;
  const avant = etatDesReferences(clone);
  const controle = jouerLeControle(clone, proscrits);
  const apres = etatDesReferences(clone);
  consigne.historique = {
    neutre: { ...controleNeutre, inchange: JSON.stringify(avantNeutre) === JSON.stringify(apresNeutre) },
    imagesSeules: { ...controle, afficheParGit: affiche, inchange: JSON.stringify(avant) === JSON.stringify(apres) },
  };
}

// Contrôle des anciennes versions (change 021, ticket 07) : vrai git, valeurs factices composées ici.
{
  const PROSCRIT = ['agence', 'fictive', '07'].join('-');
  const VALEUR = `ghp_${'a1B2c3D4e5'.repeat(3)}a1B2c3`;
  const enregistrer = (depot, message) => {
    git(depot, ['add', '--all']);
    git(depot, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', message], { env: ENVIRONNEMENT_DU_POSTE });
  };
  const depotNeuf = (nom) => {
    const clone = resolve(DEPOT_DU_CLIENT, `anciennes/${nom}`);
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    return clone;
  };
  const scenario = (depot, chemin, proscrits, valeur) => {
    const avant = etatDesReferences(depot);
    const r = spawnSync(
      globalThis.process.execPath,
      [resolve(RACINE, 'scripts/livraison.mjs'), 'controler', depot, ...(proscrits ? ['--proscrire', proscrits] : [])],
      { encoding: 'utf8', stdio: 'pipe', env: ENVIRONNEMENT_AVEC_CLE },
    );
    const apres = etatDesReferences(depot);
    return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}`, chemin, proscrit: proscrits || undefined, valeur, inchange: JSON.stringify(avant) === JSON.stringify(apres) };
  };

  // Identifiant puis retiré du fichier ; autre fichier supprimé ensuite.
  const a = depotNeuf('identifiant');
  writeFileSync(resolve(a, 'notes-integrateur.md'), `Réalisé par ${PROSCRIT}\n`);
  writeFileSync(resolve(a, 'remerciements.md'), `Merci ${PROSCRIT}\n`);
  enregistrer(a, 'ajout');
  writeFileSync(resolve(a, 'notes-integrateur.md'), 'Notes.\n');
  git(a, ['rm', '--quiet', 'remerciements.md']);
  enregistrer(a, 'retrait');
  const identifiant = scenario(a, 'notes-integrateur.md', PROSCRIT);
  const supprime = scenario(a, 'remerciements.md', PROSCRIT);

  // Seule la branche des images porte l'identifiant dans une version ancienne.
  const i = depotNeuf('images');
  const arbreImages = resolve(DEPOT_DU_CLIENT, 'anciennes/images-arbre');
  git(i, ['worktree', 'add', '--quiet', arbreImages, 'media']);
  mkdirSync(resolve(arbreImages, 'medias'), { recursive: true });
  writeFileSync(resolve(arbreImages, 'medias/legende-ancienne.json'), `{"legende":"${PROSCRIT}"}\n`);
  enregistrer(arbreImages, 'images');
  writeFileSync(resolve(arbreImages, 'medias/legende-ancienne.json'), '{"legende":""}\n');
  enregistrer(arbreImages, 'images retirées');
  git(i, ['worktree', 'remove', '--force', arbreImages]);
  const images = scenario(i, 'medias/legende-ancienne.json', PROSCRIT);

  // Clé factice enregistrée puis retirée ; contrôle avec puis sans identifiant désigné.
  const c = depotNeuf('cle');
  writeFileSync(resolve(c, 'jeton-ancien.yml'), `a: 1\njeton: ${VALEUR}\n`);
  enregistrer(c, 'ajout');
  writeFileSync(resolve(c, 'jeton-ancien.yml'), 'a: 1\n');
  enregistrer(c, 'retrait');
  const cle = scenario(c, 'jeton-ancien.yml', PROSCRIT, VALEUR);
  const sansProscrits = scenario(c, 'jeton-ancien.yml', '', VALEUR);

  const propre = depotNeuf('propre');
  const { code, sortie } = scenario(propre, '', PROSCRIT);
  // Une ancienne version binaire (octets nuls) suivie, dans la lecture, d'une ancienne version qui porte l'identifiant.
  const d = depotNeuf('binaire');
  writeFileSync(resolve(d, 'aa-binaire.bin'), globalThis.Buffer.from([0x89, 0x00, 0xff, 0x00, 0x0a, 0x00, 0xc3]));
  writeFileSync(resolve(d, 'zz-notes-integrateur.md'), `Réalisé par ${PROSCRIT}\n`);
  enregistrer(d, 'ajout');
  git(d, ['rm', '--quiet', 'aa-binaire.bin', 'zz-notes-integrateur.md']);
  enregistrer(d, 'retrait');
  const binaire = scenario(d, 'zz-notes-integrateur.md', PROSCRIT);

  consigne.anciennes = { identifiant, supprime, images, cle, sansProscrits, binaire, propre: { code, sortie } };
}

// La clé d'accès pendant le contrôle (change 022, ticket 01) : un faux `git`, en tête du PATH, relève ses
// arguments et si la clé lui est parvenue, puis passe la main au vrai `git` (chemin absolu, mêmes
// arguments, même entrée, même environnement). Le même contrôle est joué sans faux `git` : même verdict.
{
  const vraiGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  if (vraiGit === '') echouer('git est introuvable : le faux git du banc ne peut pas lui passer la main.');
  const dossierFaux = resolve(DEPOT_DU_CLIENT, 'faux-git');
  const releveFaux = resolve(DEPOT_DU_CLIENT, 'faux-git-releve.txt');
  mkdirSync(dossierFaux, { recursive: true });
  writeFileSync(
    resolve(dossierFaux, 'git'),
    `#!/bin/sh\nif [ -n "$CLOUDFLARE_API_TOKEN" ]; then c=oui; else c=non; fi\nprintf 'cle=%s args=%s\\n' "$c" "$*" >> '${releveFaux}'\nexec '${vraiGit}' "$@"\n`,
    { mode: 0o755 },
  );
  const depot = resolve(DEPOT_DU_CLIENT, 'b/depot');
  // Un identifiant est désigné pour que le contrôle lise aussi l'historique (`git log --all`) : valeur
  // factice composée ici, absente du dépôt contrôlé.
  const proscrit = ['identifiant', 'banc', String(40 * 1000 + 22)].join('-');
  const jouer = (env) => {
    const r = spawnSync(globalThis.process.execPath, [resolve(RACINE, 'scripts/livraison.mjs'), 'controler', depot, '--proscrire', proscrit], { encoding: 'utf8', stdio: 'pipe', env });
    return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
  };
  const sansFaux = jouer(ENVIRONNEMENT_AVEC_CLE);
  const avecFaux = jouer({ ...ENVIRONNEMENT_AVEC_CLE, PATH: `${dossierFaux}:${ENVIRONNEMENT_AVEC_CLE.PATH ?? ''}` });
  consigne.cleDuControle = {
    cle: CLE_FACTICE,
    sansFaux,
    avecFaux,
    releves: existsSync(releveFaux) ? readFileSync(releveFaux, 'utf8').split('\n').filter(Boolean) : [],
  };
}

// Change 023, ticket 04 : clone en retard sur le dépôt du client, origine injoignable, filet de l'envoi refusé.
{
  const racine = resolve(DEPOT_DU_CLIENT, 'retard');
  const figer = (depot) => ({
    ...etatDesReferences(depot),
    fichiers: empreintes(depot, 'HEAD'),
    entreesALaRacine: readdirSync(depot).filter((nom) => nom !== '.git').sort(parUniteDeCode),
  });
  const propreDe = (depot) => git(depot, ['status', '--porcelain']).stdout.trim() === '';
  const tete = (depot) => git(depot, ['rev-parse', 'HEAD']).stdout.trim();
  // Dépôt du client (nu) et clone préparé puis envoyé, comme le fait l'intégrateur.
  const preparer = (nom) => {
    const nu = resolve(racine, `${nom}/client.git`);
    mkdirSync(nu, { recursive: true });
    git(nu, ['init', '--quiet', '--bare', '--initial-branch=main']);
    const clone = resolve(racine, `${nom}/depot`);
    cloneVide(clone);
    git(clone, ['remote', 'add', 'origin', nu]);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    git(clone, ['push', '--quiet', 'origin', 'HEAD:main']);
    return { nu, clone };
  };
  // Une publication de l'éditrice : un enregistrement ajouté au dépôt du client depuis un autre clone.
  const publier = (nu, nom) => {
    const autre = resolve(racine, `${nom}/editrice`);
    git(racine, ['clone', '--quiet', nu, autre]);
    writeFileSync(resolve(autre, 'content/publication.json'), '{"marque":"publie"}\n');
    git(autre, ['add', '--all']);
    git(autre, [...IDENTITE, '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'publication']);
    git(autre, ['push', '--quiet', 'origin', 'HEAD:main']);
    return tete(autre);
  };

  const a = preparer('en-retard');
  const manquant = publier(a.nu, 'en-retard');
  const avantA = figer(a.clone);
  const gesteA = jouerLeGeste(PRODUIT_JETABLE, a.clone, null, ETIQUETTE_SUIVANTE);
  const enRetard = { geste: gesteA, avant: avantA, apres: figer(a.clone), propre: propreDe(a.clone), enregistrementManquant: manquant };

  const b = preparer('injoignable');
  git(b.clone, ['remote', 'set-url', 'origin', resolve(racine, 'injoignable/inexistant.git')]);
  const avantB = figer(b.clone);
  const gesteB = jouerLeGeste(PRODUIT_JETABLE, b.clone, null, ETIQUETTE_SUIVANTE);
  const injoignable = { geste: gesteB, avant: avantB, apres: figer(b.clone), propre: propreDe(b.clone) };

  const c = preparer('filet');
  const preparation = jouerLeGeste(PRODUIT_JETABLE, c.clone, null, ETIQUETTE_SUIVANTE);
  const publication = publier(c.nu, 'filet');
  const envoi = git(c.clone, ['push', 'origin', 'HEAD:main'], { tolerer: true });
  const teteDuDepotDuClient = git(c.nu, ['rev-parse', 'refs/heads/main']).stdout.trim();
  const publicationPresente = git(c.nu, ['cat-file', '-e', `${publication}^{commit}`], { tolerer: true }).status === 0;
  // La clé d'accès pendant l'interrogation de l'origine : même relevé par faux `git` que le change 022. Le faux
  // `git`, en tête du PATH, note ses arguments et si la clé lui est parvenue, puis passe la main au vrai.
  const vraiGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  if (vraiGit === '') echouer('git est introuvable : le faux git du banc ne peut pas lui passer la main.');
  const dossierFaux = resolve(racine, 'faux-git');
  const releveFaux = resolve(racine, 'faux-git-releve.txt');
  mkdirSync(dossierFaux, { recursive: true });
  writeFileSync(
    resolve(dossierFaux, 'git'),
    `#!/bin/sh\nif [ -n "$CLOUDFLARE_API_TOKEN" ]; then c=oui; else c=non; fi\nprintf 'cle=%s args=%s\\n' "$c" "$*" >> '${releveFaux}'\nexec '${vraiGit}' "$@"\n`,
    { mode: 0o755 },
  );
  const d = preparer('sans-cle');
  const rejoue = spawnSync(
    globalThis.process.execPath,
    [resolve(RACINE, 'scripts/livraison.mjs'), 'depot', d.clone, '--version', ETIQUETTE_SUIVANTE],
    { cwd: PRODUIT_JETABLE, encoding: 'utf8', stdio: 'pipe', env: { ...ENVIRONNEMENT_AVEC_CLE, PATH: `${dossierFaux}:${ENVIRONNEMENT_AVEC_CLE.PATH ?? ''}` } },
  );
  const sansCle = {
    cle: CLE_FACTICE,
    geste: { code: rejoue.status, sortie: `${rejoue.stdout ?? ''}${rejoue.stderr ?? ''}` },
    releveDeLOrigine: existsSync(releveFaux) ? readFileSync(releveFaux, 'utf8').split('\n').filter(Boolean) : [],
  };

  // Change 028, ticket 01 : le clone porte un enregistrement non envoyé ; puis le même, auquel manque en plus un
  // enregistrement reçu par le dépôt du client, et qui le connaît (les deux historiques ont divergé).
  const enregistrerSansEnvoyer = (clone) => {
    writeFileSync(resolve(clone, 'notes-non-envoyees.md'), 'Notes.\n');
    git(clone, ['add', '--all']);
    git(clone, [...IDENTITE, '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'non envoyé']);
    return tete(clone);
  };
  const teteRecue = (nu) => git(nu, ['rev-parse', 'refs/heads/main']).stdout.trim();
  const e = preparer('en-avance');
  const nonEnvoye = enregistrerSansEnvoyer(e.clone);
  const recuAvant = teteRecue(e.nu);
  const gesteE = jouerLeGeste(PRODUIT_JETABLE, e.clone, null, ETIQUETTE_SUIVANTE);
  const enAvance = {
    geste: gesteE,
    nonEnvoyeGarde: git(e.clone, ['merge-base', '--is-ancestor', nonEnvoye, 'HEAD'], { tolerer: true }).status === 0,
    nouvelleTete: tete(e.clone) !== nonEnvoye,
    depotDuClientInchange: teteRecue(e.nu) === recuAvant,
    propre: propreDe(e.clone),
  };

  const f = preparer('diverge');
  publier(f.nu, 'diverge');
  enregistrerSansEnvoyer(f.clone);
  git(f.clone, ['fetch', '--quiet', 'origin']);
  const avantF = figer(f.clone);
  const gesteF = jouerLeGeste(PRODUIT_JETABLE, f.clone, null, ETIQUETTE_SUIVANTE);
  const diverge = { geste: gesteF, avant: avantF, apres: figer(f.clone), propre: propreDe(f.clone) };

  consigne.retard = {
    enRetard,
    enAvance,
    diverge,
    injoignable,
    sansCle,
    filet: { preparation, publication, envoi: { code: envoi.status, sortie: `${envoi.stdout ?? ''}${envoi.stderr ?? ''}` }, teteDuDepotDuClient, publicationPresente },
  };
}

// Change 024, ticket 03 : la préparation dépose la procédure de reconstruction (RECONSTRUIRE.md) à la racine du dépôt.
// Le texte est lu dans la version désignée du produit (docs/RECONSTRUIRE.md) ; le contrôle d'instance est joué ensuite
// en désignant des identifiants qui ne figurent pas dans le dépôt (valeurs composées ici).
{
  const proscritsAbsents = [['identifiant', 'procedure', String(40 * 1000 + 24)].join('-'), ['absent', 'procedure', 'colibri', 'test'].join('.')].join(',');
  const dansLeProduit = (etiquette) => {
    const texte = git(PRODUIT_JETABLE, ['show', `${etiquette}:docs/RECONSTRUIRE.md`], { tolerer: true });
    const blob = git(PRODUIT_JETABLE, ['rev-parse', '--verify', '--quiet', `${etiquette}:docs/RECONSTRUIRE.md`], { tolerer: true });
    return { texte: texte.status === 0 ? texte.stdout : null, blob: blob.status === 0 ? blob.stdout.trim() : null };
  };
  const dansLeDepot = (clone) => {
    const texte = git(clone, ['show', 'HEAD:RECONSTRUIRE.md'], { tolerer: true });
    return {
      texte: texte.status === 0 ? texte.stdout : null,
      blob: empreintes(clone, 'HEAD')?.['RECONSTRUIRE.md'] ?? null,
      entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git').sort(parUniteDeCode),
      propre: git(clone, ['status', '--porcelain']).stdout.trim() === '',
    };
  };
  const procedure = { etiquette: ETIQUETTE, etiquetteSuivante: ETIQUETTE_SUIVANTE, produit: { v1: dansLeProduit(ETIQUETTE), v2: dansLeProduit(ETIQUETTE_SUIVANTE) } };
  // Deux dépôts de clients, même version, deux fichiers d'instance.
  for (const [nom, instance] of [['a', 'b.json'], ['b', 'b2.json']]) {
    const clone = resolve(DEPOT_DU_CLIENT, `procedure-${nom}/depot`);
    cloneVide(clone);
    const geste = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, instance));
    const depot = dansLeDepot(clone);
    const controle = jouerLeControle(clone, proscritsAbsents);
    procedure[nom] = { geste, depot, controle };
    if (nom === 'a') {
      // La commande que cite RECONSTRUIRE.md, jouée depuis un clone du dépôt préparé (jamais bloquante).
      const dossierReconstruction = resolve(DEPOT_DU_CLIENT, 'procedure-a/reconstruction');
      rmSync(dossierReconstruction, { recursive: true, force: true });
      mkdirSync(dossierReconstruction, { recursive: true });
      const cloneReconstruction = resolve(dossierReconstruction, 'clone');
      const clonage = spawnSync('git', ['clone', '--quiet', clone, cloneReconstruction], { encoding: 'utf8', stdio: 'pipe' });
      procedure.reconstruire =
        clonage.status === 0
          ? jouerLaReconstruction(cloneReconstruction, dossierReconstruction)
          : { code: clonage.status, sortie: `git clone a échoué : ${clonage.stderr}`, fichiers: [] };
      // Rejeu avec la version plus récente sur le dépôt déjà préparé.
      const rejeu = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
      procedure.rejeu = { geste: rejeu, depot: dansLeDepot(clone) };
    }
  }
  consigne.procedure = procedure;
}

// Change 024, ticket 04 : les fiches d'images du dépôt et les octets de la branche des images, sous la même identité.
// Relevé du dépôt préparé (contenu de départ) puis d'un dépôt où une publication a posé une image ajoutée.
{
  const lireLesFiches = (depot) => {
    const noms = git(depot, ['ls-tree', '--name-only', 'HEAD', 'content/medias/'], { tolerer: true });
    if (noms.status !== 0) return [];
    return noms.stdout
      .split('\n')
      .filter((n) => n.endsWith('.json'))
      .map((chemin) => ({ chemin, fiche: JSON.parse(git(depot, ['show', `HEAD:${chemin}`]).stdout) }));
  };
  const octetsDeLaBranche = (depot) => Object.keys(empreintes(depot, 'media') ?? {});
  const clone = resolve(DEPOT_DU_CLIENT, 'procedure-a/depot');
  const depart = { fiches: lireLesFiches(clone), octets: octetsDeLaBranche(clone) };
  // Publication d'une image ajoutée : fiche dans le dépôt, octets sous la même identité sur la branche des images.
  const identite = 'media-ajoutee-par-l-editrice';
  const fiche = { id: identite, nomOrigine: 'photo-atelier.png', format: 'png', largeur: 800, hauteur: 600, description: 'Photo de l\'atelier' };
  mkdirSync(resolve(clone, 'content/medias'), { recursive: true });
  writeFileSync(resolve(clone, `content/medias/${identite}.json`), `${JSON.stringify(fiche, null, 2)}\n`);
  git(clone, ['add', '--all']);
  git(clone, [...IDENTITE, 'commit', '--quiet', '-m', 'publication avec image ajoutée']);
  const arbreImages = resolve(DEPOT_DU_CLIENT, 'procedure-a/images-ajoutee');
  git(clone, ['worktree', 'add', '--quiet', arbreImages, 'media']);
  mkdirSync(resolve(arbreImages, 'medias'), { recursive: true });
  writeFileSync(resolve(arbreImages, `medias/${identite}.png`), 'octets de l\'image ajoutée');
  git(arbreImages, ['add', '--all']);
  git(arbreImages, [...IDENTITE, 'commit', '--quiet', '-m', 'publication des images']);
  git(clone, ['worktree', 'remove', '--force', arbreImages]);
  consigne.images = { depart, ajoutee: { identite, fiches: lireLesFiches(clone), octets: octetsDeLaBranche(clone) } };
}

// Change 026, tickets 03 et 04 : un arrêt une fois l'écriture commencée, provoqué par un faux `git` en tête du PATH.

const REFUSER = "echo 'commande refusée par le banc' >&2; exit 1";

/**
 * Joue `depot` avec un faux `git` : `action` remplace chaque commande que `condition` désigne, le vrai `git` reçoit
 * tout le reste. La commande est reconnue à son nom, où qu'elle soit : les options générales de git (`-C <dossier>`,
 * `-c <réglage>`…) sont passées d'abord. `condition` et `action` disposent de `$commande`, `$suite` (le mot qui la
 * suit), `$dossier` (celui de `-C`) et `$vrai` (le vrai `git`).
 * Rend l'issue du geste et, pour chaque commande désignée, le nombre de fichiers que l'index portait alors en attente.
 */
function jouerAvecUnFauxGit(dossier, clone, { condition, action = REFUSER }, instance, version) {
  const vraiGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  if (vraiGit === '') echouer('git est introuvable : le faux git du banc ne peut pas lui passer la main.');
  const dossierFaux = resolve(dossier, 'faux-git');
  const releveFaux = resolve(dossier, 'faux-git-releve.txt');
  mkdirSync(dossierFaux, { recursive: true });
  writeFileSync(
    resolve(dossierFaux, 'git'),
    String.raw`#!/bin/sh
vrai='${vraiGit}'
dossier=. commande= suite= attendu=
for mot do
  if [ -n "$attendu" ]; then
    if [ "$attendu" = -C ]; then dossier=$mot; fi
    attendu=
  elif [ -z "$commande" ]; then
    case "$mot" in
      -C | -c | --git-dir | --work-tree | --namespace) attendu=$mot ;;
      -*) ;;
      *) commande=$mot ;;
    esac
  else
    suite=$mot
    break
  fi
done
if ${condition}; then
  attente=$("$vrai" -C "$dossier" diff --cached --name-only | wc -l)
  printf '%s %s\n' "$commande" "$attente" >> '${releveFaux}'
  ${action}
fi
exec "$vrai" "$@"
`,
    { mode: 0o755 },
  );
  const r = spawnSync(
    globalThis.process.execPath,
    [resolve(RACINE, 'scripts/livraison.mjs'), 'depot', clone, '--version', version, ...(instance === null ? [] : ['--instance', instance])],
    { cwd: PRODUIT_JETABLE, encoding: 'utf8', stdio: 'pipe', env: { ...ENVIRONNEMENT_AVEC_CLE, PATH: `${dossierFaux}:${ENVIRONNEMENT_AVEC_CLE.PATH ?? ''}` } },
  );
  const lignes = existsSync(releveFaux) ? readFileSync(releveFaux, 'utf8').split('\n').filter(Boolean) : [];
  return {
    geste: { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` },
    designees: lignes.map((ligne) => {
      const [commande, attente] = ligne.split(/\s+/);
      return { commande, enAttente: Number(attente) };
    }),
  };
}

// Ticket 03 : l'ajout ou l'enregistrement des fichiers échoue, sur un dépôt déjà préparé puis sur un dépôt vide ;
// puis la remise en état échoue à son tour. L'état du dépôt est relevé avant et après.
{
  const racine = resolve(DEPOT_DU_CLIENT, 'arret');
  const releverLEtat = (clone) => ({
    fichiers: empreintes(clone, 'HEAD'),
    dernierEnregistrement: git(clone, ['rev-parse', '--verify', '--quiet', 'HEAD'], { tolerer: true }).stdout.trim(),
    index: git(clone, ['ls-files']).stdout,
    statut: git(clone, ['status', '--porcelain']).stdout,
    entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git').sort(parUniteDeCode),
  });
  const jouerLArret = (nom, etat, commandes, nomDuDepot = 'depot') => {
    const dossier = resolve(racine, nom);
    const clone = resolve(dossier, nomDuDepot);
    cloneVide(clone);
    if (etat === 'prepare') jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    const avant = releverLEtat(clone);
    const condition = commandes.map((commande) => `[ "$commande" = ${commande} ]`).join(' || ');
    const [instance, version] = etat === 'prepare' ? [null, ETIQUETTE_SUIVANTE] : [resolve(INSTANCES, 'b.json'), ETIQUETTE];
    const joue = jouerAvecUnFauxGit(dossier, clone, { condition }, instance, version);
    return { clone, releve: { ...joue, avant, apres: releverLEtat(clone) } };
  };
  // La commande de secours est lue dans le message et lancée telle quelle, avec le vrai `git`. `GIT_CEILING_DIRECTORIES` :
  // un chemin mal protégé ne doit jamais désigner le dépôt qui contient le banc.
  const jouerLaRemise = (nom, etat, commandes) => {
    const { clone, releve } = jouerLArret(nom, etat, commandes, "dépôt de l'atelier");
    const secours = /lancez : (git -C .*)$/m.exec(releve.geste.sortie)?.[1] ?? null;
    const r = secours === null ? null : spawnSync('sh', ['-c', secours], { cwd: resolve(racine, nom), encoding: 'utf8', stdio: 'pipe', env: { ...ENVIRONNEMENT_DU_POSTE, GIT_CEILING_DIRECTORIES: DEPOT_DU_CLIENT } });
    return {
      ...releve,
      secours,
      issueDuSecours: r === null ? null : { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` },
      apresLeSecours: releverLEtat(clone),
    };
  };
  // Change 027, ticket 02 : l'enregistrement pose un vrai verrou d'index avant d'échouer ; la vraie remise en état bute
  // alors dessus. La raison attendue est relevée en rejouant cette commande avec le vrai `git`, le verrou toujours là.
  const jouerLaRemiseSurUnVerrou = () => {
    const dossier = resolve(racine, 'remise-verrou');
    const clone = resolve(dossier, "dépôt du site vitrine de l'atelier");
    cloneVide(clone);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    const verrouiller = {
      condition: '[ "$commande" = commit ]',
      action: `: > "$("$vrai" -C "$dossier" rev-parse --absolute-git-dir)/index.lock"\n  ${REFUSER}`,
    };
    const joue = jouerAvecUnFauxGit(dossier, clone, verrouiller, null, ETIQUETTE_SUIVANTE);
    const r = spawnSync('git', ['-C', clone, 'reset', '--hard', 'HEAD'], { encoding: 'utf8', stdio: 'pipe', env: ENVIRONNEMENT_AVEC_CLE });
    return { ...joue, remiseRejouee: { code: r.status, raison: (r.stderr ?? '').split('\n')[0] } };
  };
  const { releve: prepare } = jouerLArret('prepare', 'prepare', ['add']);
  const { releve: vide } = jouerLArret('vide', 'vide', ['add']);
  consigne.arret = {
    prepare: { ...prepare, ajoutsRefuses: prepare.designees.length },
    vide: { ...vide, ajoutsRefuses: vide.designees.length },
    enregistrementPrepare: jouerLArret('enregistrement-prepare', 'prepare', ['commit']).releve,
    enregistrementVide: jouerLArret('enregistrement-vide', 'vide', ['commit']).releve,
    remise: {
      reprise: jouerLaRemise('remise-reprise', 'prepare', ['commit', 'reset']),
      nettoyage: jouerLaRemise('remise-nettoyage', 'prepare', ['add', 'clean']),
      vidage: jouerLaRemise('remise-vidage', 'vide', ['commit', 'read-tree']),
    },
    verrou: jouerLaRemiseSurUnVerrou(),
  };
}

// Ticket 04 : l'amorce de la branche des images échoue une fois l'enregistrement principal posé, sur un dépôt vide ; la
// même commande est ensuite rejouée sans faux `git`.
{
  const racine = resolve(DEPOT_DU_CLIENT, 'amorce');
  const DANS_LA_BRANCHE = '[ "${dossier##*/}" = branche-media ]';
  const CREATION = '[ "$commande" = worktree ] && [ "$suite" = add ]';
  const ARRETS_DE_L_AMORCE = {
    creation: { condition: CREATION },
    // Aucune commande git ne copie les images : la branche est créée pour de vrai, puis un fichier prend, dans son
    // arbre de travail, la place du dossier où elles vont. C'est la copie sur le disque qui échoue, quel que soit le compte.
    copie: {
      condition: CREATION,
      action: `"$vrai" "$@" || exit $?
  arbre=$("$vrai" -C "$dossier" worktree list --porcelain | sed -n 's/^worktree //p' | tail -n 1)
  : > "$arbre/medias"
  exit 0`,
    },
    ajout: { condition: `[ "$commande" = add ] && ${DANS_LA_BRANCHE}` },
    enregistrement: { condition: `[ "$commande" = commit ] && ${DANS_LA_BRANCHE}` },
  };
  const releverLAmorce = (clone) => ({
    dernierEnregistrement: git(clone, ['rev-parse', '--verify', '--quiet', 'HEAD'], { tolerer: true }).stdout.trim(),
    statut: git(clone, ['status', '--porcelain']).stdout,
    images: empreintes(clone, 'media'),
    arbresDeTravail: git(clone, ['worktree', 'list', '--porcelain']).stdout.split('\n').filter((l) => l.startsWith('worktree ')).length,
  });
  consigne.amorce = {};
  for (const [nom, arret] of Object.entries(ARRETS_DE_L_AMORCE)) {
    const dossier = resolve(racine, nom);
    const clone = resolve(dossier, 'depot');
    cloneVide(clone);
    const { geste, designees } = jouerAvecUnFauxGit(dossier, clone, arret, resolve(INSTANCES, 'b.json'), ETIQUETTE);
    const apresLArret = releverLAmorce(clone);
    const rejeu = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    consigne.amorce[nom] = { geste, refus: designees.length, apresLArret, rejeu, apresLeRejeu: releverLAmorce(clone) };
  }

  // Change 028, ticket 01 : dépôt déjà envoyé, sans branche des images ; le passage suivant pose un nouvel
  // enregistrement principal, non envoyé, puis s'arrête sur la branche des images. La même commande est rejouée.
  {
    const dossier = resolve(racine, 'en-avance');
    const nu = resolve(dossier, 'client.git');
    mkdirSync(nu, { recursive: true });
    git(nu, ['init', '--quiet', '--bare', '--initial-branch=main']);
    const clone = resolve(dossier, 'depot');
    cloneVide(clone);
    git(clone, ['remote', 'add', 'origin', nu]);
    jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    git(clone, ['push', '--quiet', 'origin', 'HEAD:main']);
    git(clone, ['branch', '--quiet', '-D', 'media']);
    const recu = releverLAmorce(clone).dernierEnregistrement;
    const { geste, designees } = jouerAvecUnFauxGit(dossier, clone, ARRETS_DE_L_AMORCE.enregistrement, null, ETIQUETTE_SUIVANTE);
    const apresLArret = releverLAmorce(clone);
    const rejeu = jouerLeGeste(PRODUIT_JETABLE, clone, null, ETIQUETTE_SUIVANTE);
    consigne.amorceEnAvance = { recu, geste, refus: designees.length, apresLArret, rejeu, apresLeRejeu: releverLAmorce(clone) };
  }

  // Change 027, ticket 04 : le ménage de l'amorce échoue à son tour, et la branche des images ou son arbre de travail
  // restent. La commande est lue dans le message et lancée telle quelle avec le vrai `git`, puis la préparation rejouée.
  const POSE = `[ "$commande" = commit ] && ${DANS_LA_BRANCHE}`;
  const RETRAIT_DE_L_ARBRE = '[ "$commande" = worktree ] && [ "$suite" = remove ]';
  const RETRAIT_DE_LA_BRANCHE = '[ "$commande" = branch ]';
  // Enregistre pour de vrai sur la branche des images, puis rend un échec.
  const POSER_PUIS_REFUSER = `if [ "$commande" = commit ]; then "$vrai" "$@" || exit $?; fi
  ${REFUSER}`;
  const MENAGES_EN_ECHEC = {
    branche: { condition: `{ ${POSE}; } || ${RETRAIT_DE_LA_BRANCHE}`, action: POSER_PUIS_REFUSER },
    arbre: { condition: `{ ${POSE}; } || { ${RETRAIT_DE_L_ARBRE}; }` },
    'les-deux': { condition: `{ ${POSE}; } || { ${RETRAIT_DE_L_ARBRE}; }`, action: POSER_PUIS_REFUSER },
  };
  // Un mot d'une commande `sh` : nu, entre apostrophes, ou apostrophe échappée.
  const MOT = String.raw`(?:'[^']*'|\\'|[^\s';])+`;
  const RETRAIT = `git -C ${MOT} (?:worktree remove --force ${MOT}|branch -D media)`;
  const COMMANDE_DU_MENAGE = new RegExp(`${RETRAIT}(?: ?; ${RETRAIT})*`);
  const identitesDesignees = (clone) =>
    git(clone, ['ls-tree', '--name-only', 'HEAD', 'content/medias/'])
      .stdout.split('\n')
      .filter((chemin) => chemin.endsWith('.json'))
      .map((chemin) => JSON.parse(git(clone, ['show', `HEAD:${chemin}`]).stdout).id);
  consigne.amorceRestee = {};
  for (const [nom, arret] of Object.entries(MENAGES_EN_ECHEC)) {
    const dossier = resolve(racine, `restee-${nom}`);
    // Chemin à espaces et apostrophe : la commande donnée doit se coller telle quelle.
    const clone = resolve(dossier, "dépôt de l'atelier");
    cloneVide(clone);
    const { geste, designees } = jouerAvecUnFauxGit(dossier, clone, arret, resolve(INSTANCES, 'b.json'), ETIQUETTE);
    const apresLArret = releverLAmorce(clone);
    const commande = COMMANDE_DU_MENAGE.exec(geste.sortie)?.[0] ?? null;
    const r = commande === null ? null : spawnSync('sh', ['-c', commande], { cwd: dossier, encoding: 'utf8', stdio: 'pipe', env: { ...ENVIRONNEMENT_DU_POSTE, GIT_CEILING_DIRECTORIES: DEPOT_DU_CLIENT } });
    const issueDeLaCommande = r === null ? null : { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
    const apresLaCommande = releverLAmorce(clone);
    const rejeu = jouerLeGeste(PRODUIT_JETABLE, clone, resolve(INSTANCES, 'b.json'));
    consigne.amorceRestee[nom] = {
      geste,
      refusees: designees.map((d) => d.commande),
      apresLArret,
      commande,
      issueDeLaCommande,
      apresLaCommande,
      rejeu,
      apresLeRejeu: releverLAmorce(clone),
      identites: identitesDesignees(clone),
    };
  }
}

// Change 027, ticket 03 : un poste sans `tar`. Le PATH ne porte que `git` et `sh` ; la préparation d'un dépôt vide
// bute sur l'extraction de la version.
{
  const dossier = resolve(DEPOT_DU_CLIENT, 'sans-tar');
  const clone = resolve(dossier, 'depot');
  const commandes = resolve(dossier, 'commandes');
  cloneVide(clone);
  mkdirSync(commandes, { recursive: true });
  for (const nom of ['git', 'sh']) {
    const vraie = spawnSync('sh', ['-c', `command -v ${nom}`], { encoding: 'utf8' }).stdout.trim();
    if (vraie === '') echouer(`${nom} est introuvable : le banc ne peut pas composer un poste sans tar.`);
    symlinkSync(vraie, resolve(commandes, nom));
  }
  const env = { ...ENVIRONNEMENT_AVEC_CLE, PATH: commandes };
  const tarTrouve = spawnSync(resolve(commandes, 'sh'), ['-c', 'command -v tar'], { stdio: 'pipe', env }).status === 0;
  const r = spawnSync(
    globalThis.process.execPath,
    [resolve(RACINE, 'scripts/livraison.mjs'), 'depot', clone, '--version', ETIQUETTE, '--instance', resolve(INSTANCES, 'b.json')],
    { cwd: PRODUIT_JETABLE, encoding: 'utf8', stdio: 'pipe', env },
  );
  consigne.sansTar = {
    tarTrouve,
    geste: { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` },
    aUnCommit: git(clone, ['rev-parse', '--verify', '--quiet', 'HEAD'], { tolerer: true }).status === 0,
    aUneBrancheMedia: git(clone, ['rev-parse', '--verify', '--quiet', 'refs/heads/media'], { tolerer: true }).status === 0,
    entreesALaRacine: readdirSync(clone).filter((n) => n !== '.git'),
  };
}

writeFileSync(resolve(DEPOT_DU_CLIENT, 'resultat.json'), JSON.stringify(consigne));
globalThis.console.log(`✔ dépôts du client préparés et consignés dans ${resolve(DEPOT_DU_CLIENT, 'resultat.json')}`);

// --- Issue #496 : ce que l'outil de livraison branche sur le vrai poste, disque et lanceur en flux. ---

/** Aucun droit ne se refuse au super-utilisateur : les cas d'accès fermé ne sont alors pas joués, et le test le dit. */
const SUPER_UTILISATEUR = globalThis.process.getuid?.() === 0;

/** Le dossier est-il ouvert en écriture et hors de tout dépôt, d'après les marques que l'outil cherche lui-même ? */
function estHorsDeToutDepot(dossier) {
  try {
    accessSync(dossier, constants.W_OK | constants.X_OK);
    let courant = realpathSync(dossier);
    while (!['.git', 'HEAD'].some((marque) => lstatSync(resolve(courant, marque), { throwIfNoEntry: false }))) {
      if (courant === dirname(courant)) return true;
      courant = dirname(courant);
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Crée le dossier temporaire des essais, hors de tout dépôt même si celui du poste (`TMPDIR`) est dans un dépôt.
 * `GIT_CEILING_DIRECTORIES` n'y suffirait pas : il borne git, pas la recherche que l'outil fait sur le disque.
 */
function creerUnDossierHorsDeToutDepot() {
  const accueil = [tmpdir(), '/tmp', '/var/tmp', '/dev/shm'].find(estHorsDeToutDepot);
  if (accueil === undefined) echouer('aucun dossier temporaire hors de tout dépôt versionné : en désigner un par TMPDIR.');
  return mkdtempSync(resolve(accueil, 'colibri-livraison-'));
}

/**
 * Retire le dossier à la fin du script, quelle qu'elle soit : succès, `echouer`, erreur ou interruption. Un signal
 * reçu pendant un essai est traité dès que la main revient ; seul un arrêt forcé (SIGKILL) laisse le dossier.
 */
function retirerALaFin(dossier, fermes) {
  globalThis.process.once('exit', () => {
    for (const chemin of fermes) if (existsSync(chemin)) chmodSync(chemin, 0o700);
    rmSync(dossier, { recursive: true, force: true });
  });
  for (const [signal, code] of [['SIGHUP', 129], ['SIGINT', 130], ['SIGTERM', 143]]) {
    globalThis.process.once(signal, () => globalThis.process.exit(code));
  }
}

/**
 * Joue les gestes de l'outil sur des chemins d'un dossier temporaire, hors de tout dépôt : un dossier du projet
 * serait dans le sien. Les chemins sont relatifs, pour que les messages ne portent aucun chemin de la machine.
 * `base`, `semer` et `inventaire` ne visent que des dossiers sans `instance.json` lisible : wrangler n'est jamais lancé.
 */
function jouerLesGestesAuPoste() {
  const dossier = creerUnDossierHorsDeToutDepot();
  const fermes = [resolve(dossier, 'ferme'), resolve(dossier, 'instance-fermee/instance.json')];
  const lectureSeule = resolve(dossier, 'lecture-seule');
  retirerALaFin(dossier, [...fermes, lectureSeule]);
  const creer = (nom) => {
    mkdirSync(resolve(dossier, nom), { recursive: true });
    return resolve(dossier, nom);
  };
  const depot = (nom) => {
    git(creer(nom), ['init', '--quiet', '--initial-branch=main']);
    cpSync(resolve(INSTANCES, 'b.json'), resolve(dossier, nom, 'instance.json'));
    git(resolve(dossier, nom), ['add', '--all']);
    git(resolve(dossier, nom), [...IDENTITE, 'commit', '--quiet', '-m', 'dépôt du banc']);
  };
  creer('vide');
  writeFileSync(resolve(dossier, 'fichier'), 'un fichier\n');
  writeFileSync(resolve(creer('porte-head'), 'HEAD'), 'un fichier ordinaire\n');
  // `.git` est là, mais c'est un lien qui ne mène nulle part : la marque d'un dépôt abîmé.
  symlinkSync('nulle-part', resolve(creer('git-perdu'), '.git'));
  // La marque n'est visible qu'en suivant le lien : le chemin tapé, lui, n'en porte aucune.
  creer('git-perdu/sous-dossier');
  symlinkSync('git-perdu/sous-dossier', resolve(dossier, 'lien'));
  // L'arbre de travail et le sous-module dont le dépôt a disparu : selon sa version, git les dit hors de tout dépôt.
  depot('disparu');
  git(resolve(dossier, 'disparu'), ['worktree', 'add', '--quiet', '-b', 'second', resolve(dossier, 'arbre-orphelin')]);
  rmSync(resolve(dossier, 'disparu'), { recursive: true });
  writeFileSync(resolve(creer('sous-module-orphelin'), '.git'), 'gitdir: ../.git/modules/disparu\n');
  creer('sous-module-orphelin/sous-dossier');
  creer('ferme');
  creer('lecture-seule');
  depot('sain');
  depot('sans-instance');
  rmSync(resolve(dossier, 'sans-instance/instance.json'));
  depot('instance-fermee');
  for (const chemin of fermes) chmodSync(chemin, 0o000);
  chmodSync(lectureSeule, 0o555);
  const jouer = (...argv) => {
    const r = spawnSync(globalThis.process.execPath, [resolve(RACINE, 'scripts/livraison.mjs'), ...argv], {
      cwd: dossier,
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...ENVIRONNEMENT_AVEC_CLE, LC_ALL: 'C' },
    });
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
  };
  const consigner = (chemins, geste) => Object.fromEntries(chemins.map((chemin) => [chemin, geste(chemin)]));
  const siUnDroitSeRefuse = (...chemins) => (SUPER_UTILISATEUR ? [] : chemins);
  const sansInstanceLisible = ['vide', 'absent', 'fichier', ...siUnDroitSeRefuse('instance-fermee')];
  return {
    controler: consigner(
      ['vide', 'absent', 'fichier', 'porte-head', 'git-perdu', 'lien', 'sain', 'sain/.git', 'sans-instance', ...siUnDroitSeRefuse('ferme', 'instance-fermee')],
      (chemin) => jouer('controler', chemin),
    ),
    base: consigner(sansInstanceLisible, (chemin) => jouer('base', chemin)),
    semer: consigner(sansInstanceLisible, (chemin) => jouer('semer', chemin, 'client@colibri.invalid')),
    // L'emplacement est jugé avant le dépôt, qui n'a pas d'`instance.json` : rien ne part vers la plateforme.
    emplacementDeLInventaire: consigner(
      ['vide', 'absent', 'fichier', 'sain', 'arbre-orphelin', 'sous-module-orphelin', 'sous-module-orphelin/sous-dossier', ...siUnDroitSeRefuse('ferme', 'lecture-seule')],
      (chemin) => jouer('inventaire', 'sans-instance', 'client@colibri.invalid', '--sortie', chemin),
    ),
  };
}

/**
 * Outils factices de la plateforme pour jouer `inventaire` jusqu'à l'écriture : rien ne part vers un compte. Chaque
 * lecture est inscrite au journal ; `APPARAIT`, s'il est posé, fait apparaître ce fichier pendant la première.
 */
const FAUX_WRANGLER = `#!/bin/sh
echo "wrangler $*" >> "$JOURNAL"
if [ -n "$APPARAIT" ] && [ ! -e "$APPARAIT" ]; then printf 'apparu pendant le geste\\n' > "$APPARAIT"; fi
echo '[]'
`;
const FAUX_GH = `#!/bin/sh
echo "gh $*" >> "$JOURNAL"
echo '[]'
`;
/** L'API de la plateforme est doublée, et le jour est figé : le nom du fichier daté est connu d'avance. */
const FAUSSE_API = `import { appendFileSync } from 'node:fs';
const VraieDate = Date;
globalThis.Date = class extends VraieDate {
  constructor(...args) {
    super(...(args.length > 0 ? args : ['2026-12-30T10:00:00Z']));
  }
};
globalThis.fetch = async (url) => {
  appendFileSync(process.env.JOURNAL, 'api ' + new URL(url).pathname + '\\n');
  const horaires = String(url).endsWith('/schedules');
  return new Response(horaires ? '{"success":true,"result":{"schedules":[]}}' : '[]', { status: 200 });
};
`;

/**
 * Joue le geste `inventaire` entier sur le vrai disque, depuis une copie de l'outil dont wrangler, gh et l'API sont
 * factices : un emplacement libre, puis relancé ; un nom déjà pris par un dossier ou un lien ; un fichier apparu
 * pendant le geste ; un inventaire d'un autre jour.
 */
function jouerLInventaireAuPoste() {
  const dossier = creerUnDossierHorsDeToutDepot();
  retirerALaFin(dossier, []);
  const dans = (...chemin) => resolve(dossier, ...chemin);
  const poser = (chemin, texte, mode = 0o644) => {
    mkdirSync(dirname(dans(chemin)), { recursive: true });
    writeFileSync(dans(chemin), texte, { mode });
  };
  for (const chemin of ['src', 'package.json', 'scripts/livraison.mjs']) {
    cpSync(resolve(RACINE, chemin), dans('produit', chemin), { recursive: true });
  }
  poser('produit/node_modules/.bin/wrangler', FAUX_WRANGLER, 0o755);
  poser('outils/gh', FAUX_GH, 0o755);
  poser('fausse-api.mjs', FAUSSE_API);
  poser('depot/instance.json', readFileSync(resolve(INSTANCES, 'b.json'), 'utf8'));

  const fichier = 'inventaire-2026-12-30.md';
  let numero = 0;
  const jouer = (emplacement, supplement = {}) => {
    numero += 1;
    const journal = dans(`journal-${numero}`);
    writeFileSync(journal, '');
    const r = spawnSync(
      globalThis.process.execPath,
      ['--import', './fausse-api.mjs', 'produit/scripts/livraison.mjs', 'inventaire', 'depot', 'client@colibri.invalid', '--sortie', emplacement],
      {
        cwd: dossier,
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...ENVIRONNEMENT_AVEC_CLE, LC_ALL: 'C', PATH: `${dans('outils')}:${ENVIRONNEMENT_AVEC_CLE.PATH}`, JOURNAL: journal, ...supplement },
      },
    );
    return {
      issue: { code: r.status, stdout: r.stdout, stderr: r.stderr },
      lectures: readFileSync(journal, 'utf8').split('\n').filter((l) => l !== '').length,
      presents: readdirSync(dans(emplacement)).sort(parUniteDeCode),
    };
  };
  const lire = (chemin) => (existsSync(dans(chemin)) ? readFileSync(dans(chemin), 'utf8') : null);

  mkdirSync(dans('libre'));
  const premier = jouer('libre');
  const ecrit = lire(`libre/${fichier}`);
  const droits = (statSync(dans('libre', fichier)).mode & 0o777).toString(8);
  writeFileSync(dans('libre', fichier), 'rempli à la main\n', { flag: 'a' });
  const complete = lire(`libre/${fichier}`);
  const relance = jouer('libre');

  mkdirSync(dans('pris-par-un-dossier', fichier), { recursive: true });
  const parUnDossier = jouer('pris-par-un-dossier');
  poser('cible/autre.md', 'la cible du lien\n');
  const parUnLien = (emplacement, cible) => {
    mkdirSync(dans(emplacement));
    symlinkSync(`../cible/${cible}`, dans(emplacement, fichier));
    const passage = jouer(emplacement);
    return { ...passage, resteUnLien: lstatSync(dans(emplacement, fichier)).isSymbolicLink(), cible: lire(`cible/${cible}`) };
  };
  const lien = parUnLien('pris-par-un-lien', 'autre.md');
  const lienMort = parUnLien('pris-par-un-lien-mort', 'absente.md');

  mkdirSync(dans('apparu'));
  const apparu = jouer('apparu', { APPARAIT: dans('apparu', fichier) });

  poser('autre-jour/inventaire-2026-12-29.md', 'celui de la veille\n', 0o600);
  const autreJour = jouer('autre-jour');

  return {
    libre: { ...premier, texte: ecrit, droits },
    relance: { ...relance, avant: complete, apres: lire(`libre/${fichier}`) },
    dossier: { ...parUnDossier, contenu: readdirSync(dans('pris-par-un-dossier', fichier)) },
    lien,
    lienMort,
    apparu: { ...apparu, texte: lire(`apparu/${fichier}`) },
    autreJour: { ...autreJour, veille: lire('autre-jour/inventaire-2026-12-29.md'), texte: lire(`autre-jour/${fichier}`) },
  };
}

/** Écrit pour de vrai comme `inventaire` : un fichier neuf, le même nom repris, puis un nom pris par un dossier. */
async function ecrireAuPoste() {
  const dossier = resolve(AU_POSTE, 'ecriture');
  mkdirSync(resolve(dossier, 'pris.md'), { recursive: true });
  const ecrire = async (nom, texte) => {
    const erreur = await ecrireEnEntier(resolve(dossier, nom), texte).then(() => null, (e) => e.code);
    return { erreur, presents: readdirSync(dossier).sort(parUniteDeCode) };
  };
  const neuf = await ecrire('inventaire.md', 'premier\n');
  const remplace = await ecrire('inventaire.md', 'second\n');
  const fichier = resolve(dossier, 'inventaire.md');
  return { neuf, remplace, refuse: await ecrire('pris.md', 'perdu\n'), texte: readFileSync(fichier, 'utf8'), droits: (statSync(fichier).mode & 0o777).toString(8) };
}

/** Lance de vraies commandes par le lanceur en flux ; les octets de sortie sont consignés un à un. */
async function lancerEnFluxAuPoste() {
  const node = globalThis.process.execPath;
  // Rend l'entrée reçue entre deux octets qui ne sont pas du texte, puis ce que l'environnement porte.
  const echo = `const lu = require('node:fs').readFileSync(0);
    const env = [process.env.POSEE_PAR_L_APPELANT, 'CLOUDFLARE_API_TOKEN' in process.env].join();
    process.stdout.write(Buffer.concat([Buffer.from([0xff, 0x00]), lu, Buffer.from([0xfe]), Buffer.from(env)]));`;
  const consigner = ({ morceaux, ...issue }) => ({ ...issue, octets: morceaux.flatMap((m) => [...m]) });
  return {
    octets: consigner(await lancerEnFlux(node, ['-e', echo], { POSEE_PAR_L_APPELANT: 'oui', CLOUDFLARE_API_TOKEN: CLE_FACTICE }, 'é\n')),
    echec: consigner(await lancerEnFlux(node, ['-e', 'process.exit(3)'], {}, '')),
    // Plus d'octets que le tuyau n'en garde, jamais lus : l'écriture échoue, la commande a pourtant abouti.
    entreeNonLue: consigner(await lancerEnFlux(node, ['-e', 'process.exit(0)'], {}, 'x'.repeat(1024 * 1024))),
    introuvable: consigner(await lancerEnFlux('colibri-commande-absente', [], {}, 'entrée')),
  };
}

const AU_POSTE = resolve(RACINE, '.wrangler/livraison-au-poste');
rmSync(AU_POSTE, { recursive: true, force: true });
mkdirSync(AU_POSTE, { recursive: true });
writeFileSync(
  resolve(AU_POSTE, 'resultat.json'),
  JSON.stringify({
    superUtilisateur: SUPER_UTILISATEUR,
    ...jouerLesGestesAuPoste(),
    ecriture: await ecrireAuPoste(),
    inventaire: jouerLInventaireAuPoste(),
    lanceurEnFlux: await lancerEnFluxAuPoste(),
  }),
);
if (SUPER_UTILISATEUR) globalThis.console.warn("⚠ banc joué par le super-utilisateur : les cas d'accès refusé ne sont pas joués ; le rejouer sous un compte ordinaire.");
globalThis.console.log(`✔ accès de l'outil de livraison au poste consignés dans ${resolve(AU_POSTE, 'resultat.json')}`);
