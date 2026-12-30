// eslint.config.analyse.js — `npm run analyse` : la boucle d'analyse locale
// (mode 3 de la grille). Ni le style (`npm run lint`, eslint.config.js) ni le
// sens des dépendances entre zones (`npm run lint:boundaries`) — trois fichiers
// distincts à dessein, un par intention, comme la décision 6 du plan l'a posé.
//
// Ce que cette passe apporte et que les deux autres n'ont pas : le lint
// TYPE-AWARE. typescript-eslint lit le graphe de types de `tsc`, donc il voit
// ce qu'aucune passe syntaxique ne peut voir — une promesse jamais attendue,
// une valeur `any` qui traverse une frontière, une condition toujours vraie.
// S'y ajoute eslint-plugin-sonarjs : complexité cognitive, branches dupliquées,
// retours invariants.
//
// Coût : cette passe type comme `tsc` (quelques secondes ici). Pendant qu'un
// agent code, ne la jouer QUE sur les fichiers touchés :
//   npx eslint --config eslint.config.analyse.js src/le/fichier.ts
//
// PORTÉE — les `.ts`, avec la grille entière, et les `.mjs` de `scripts/`, avec
// la seule complexité cognitive (bloc à part ci-dessous). Le type-aware
// n'atteint ni `.astro` ni `.svelte` : leurs parsers tiers ne rendent pas le
// programme TypeScript que les règles à types exigent. Les îlots restent donc couverts par
// `lint:boundaries` (frontières) et par `tsc`, pas par cette passe.
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  {
    // .claude/skills/ porte des copies rapatriées telles quelles (canvas de
    // design) : leurs .d.ts ne sont dans aucun tsconfig, et l'analyse typée
    // échoue à les résoudre. Ce n'est pas du code du produit.
    ignores: [
      'dist/**',
      'node_modules/**',
      '.astro/**',
      '.wrangler/**',
      'coverage/**',
      '.stryker-tmp/**',
      'reports/**',
      '.claude/skills/**',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      sonarjs.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        // Mode recommandé depuis typescript-eslint v8 : il retrouve le
        // tsconfig de chaque fichier sans qu'on les énumère.
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Les scripts de la racine : l'outil de livraison, ceux que reçoit le client
    // et l'outillage du dépôt. Une seule règle, celle qui garde les fonctions
    // lisibles, au même plafond que les `.ts` (15, valeur par défaut de la
    // règle). Elle est purement syntaxique : ni parseur TypeScript ni types ici.
    // Limite de la règle : elle mesure les fonctions, pas le code écrit au
    // niveau du module. Aucun script n'est exclu : au relevé du 2026-12-30, la
    // fonction la plus complexe de `scripts/` est à 10.
    files: ['scripts/**/*.mjs'],
    plugins: { sonarjs },
    rules: { 'sonarjs/cognitive-complexity': 'error' },
  },
  {
    // Les tests d'intégration parlent à un worker par HTTP : `res.json()` rend
    // `any` par contrat. Laisser cette famille active ici noie le signal :
    // 456 remontées sur les tests contre 29 sur `src/` au relevé du 2026-09-11.
    // Ce n'est pas un escape-hatch sur le code de production — `src/` garde la
    // grille entière. Les règles de dépréciation (`no-deprecated`,
    // `sonarjs/deprecation`) y sont revenues le 2026-09-12, une fois `SELF`/`env`
    // de `cloudflare:test` migrés vers `cloudflare:workers`
    // (docs/chantiers/archive/2026-09-12-migration-cloudflare-workers.md).
    files: ['tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/require-await': 'off',
    },
  },
  {
    // L'étage « Parcours » (Playwright, ADR-0014) pilote l'outillage local en
    // sous-processus : `wrangler` pour préparer la base de la passe, `npx` et
    // `git` pour constater la frontière entre étages et l'intégrité du produit.
    // Les résoudre par le PATH est le contrat d'un harnais portable (poste et
    // CI) ; aucun argument n'y vient d'une entrée extérieure. `src/` garde la
    // règle.
    files: ['tests/parcours/**/*.ts'],
    rules: {
      'sonarjs/no-os-command-from-path': 'off',
    },
  },
  {
    // Le test du rejet non-https porte sa donnée d'épreuve en clair : un lien
    // `http://` sur un hôte de la liste blanche, que `lienVideoAutorise` doit
    // refuser. Ce n'est jamais une connexion — la remplacer par `https` rendrait
    // le test tautologique, et changer l'hôte le ferait rejeter pour la mauvaise
    // raison. Extinction bornée à ce fichier, à dessein : mesuré le 2026-09-12,
    // un `http://` vers un domaine réel ajouté ailleurs dans `tests/**` reste vu.
    files: ['tests/integration/regler-lien-video.test.ts'],
    rules: { 'sonarjs/no-clear-text-protocols': 'off' },
  },
  {
    // Même motif pour les liens de réseaux sociaux : le refus d'une adresse
    // `http://` (`adresse-pas-https`) s'éprouve avec une donnée en clair, jamais
    // une connexion. Extinction bornée à ces deux fichiers.
    files: [
      'tests/unit/reglages/reseaux.test.ts',
      'tests/integration/composer-reseaux.test.ts',
    ],
    rules: { 'sonarjs/no-clear-text-protocols': 'off' },
  },
);
