// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const eslintConfigPrettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'android/**', '.angular/**', 'src/assets/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
      eslintConfigPrettier,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      // Legacy-debt baseline: lint was never wired up before, so these
      // pre-existing issues are warnings (visible, burn down over time)
      // while CI still blocks NEW errors. Tighten back to 'error' as the
      // backlog is cleared.
      // prefer-inject: codebase uses constructor DI; CLAUDE.md adopts
      // inject() per-file when touched, not as a global migration.
      '@angular-eslint/prefer-inject': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@angular-eslint/use-lifecycle-interface': 'warn',
      '@angular-eslint/no-input-rename': 'warn',
      '@angular-eslint/prefer-standalone': 'warn',
    },
  },
  {
    // shared/ui is presentational: inputs, outputs and styling. It must not know about
    // pages, the store, API services or feature components, so any screen (web now,
    // a mobile shell later) can use it. Specs may reach further.
    files: ['src/app/shared/ui/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/pages/**', 'src/app/pages/**'],
              message: 'shared/ui must not import from pages. Pass data in through inputs.',
            },
            {
              group: ['**/store/**', 'src/app/store/**'],
              message: 'shared/ui must not import the store. Pass data in through inputs.',
            },
            {
              group: ['**/services/api-service/**', 'src/app/services/api-service/**'],
              message: 'shared/ui must not call API services. Pass data in through inputs.',
            },
            {
              group: ['**/components/**', 'src/app/components/**'],
              message: 'shared/ui must not import feature components.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/click-events-have-key-events': 'off',
      '@angular-eslint/template/interactive-supports-focus': 'off',
      '@angular-eslint/template/elements-content': 'off',
      // A11y: these were cleared in the accessibility pass, kept as errors.
      '@angular-eslint/template/label-has-associated-control': 'error',
      '@angular-eslint/template/alt-text': 'error',
      // Remaining a11y/template backlog — warn for now.
      '@angular-eslint/template/eqeqeq': 'warn',
    },
  }
);
