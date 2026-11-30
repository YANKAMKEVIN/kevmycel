import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report', 'outils', 'android', 'ios', 'e2e/out'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Garde-fou : aucun fichier de plus de 400 lignes (lignes vides et commentaires compris).
      'max-lines': ['error', { max: 400, skipBlankLines: false, skipComments: false }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  // Kit de l'appli Android : scripts Node (construction, icônes) et parcours sur émulateur, dont les
  // fonctions passées à page.evaluate s'exécutent dans la page (window, document). Le journal console fait partie du rapport.
  {
    files: ['mobile/**/*.mjs', 'e2e/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-console': 'off' },
  },
);
