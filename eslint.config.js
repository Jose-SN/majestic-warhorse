// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const eslintConfigPrettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'android/**', '.angular/**', 'apps/web/src/assets/**'],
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
    // Libraries know nothing about an app: no imports from apps/, the web app aliases or pages.
    // Specs may reach further.
    files: ['libs/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@web-*', '@web-*/**', '**/apps/**'], message: 'A library must not import app code. Pass data in through inputs or providers.' },
            { group: ['**/pages/**'], message: 'A library must not import pages.' },
          ],
        },
      ],
    },
  },
  {
    // shared-ui is presentational: data comes in through inputs and providers, never from the store or API services.
    files: ['libs/shared-ui/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@web-*', '@web-*/**', '**/apps/**'], message: 'A library must not import app code. Pass data in through inputs or providers.' },
            { group: ['**/pages/**'], message: 'A library must not import pages.' },
            { group: ['@shared-services/store/**', '@shared-services/api-service/**', '@shared-services/core/**'], message: 'shared-ui must not import the store or API services. Pass data in through inputs.' },
          ],
        },
      ],
    },
  },
  {
    // shared-services sits below shared-ui: services never import components.
    files: ['libs/shared-services/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@web-*', '@web-*/**', '**/apps/**'], message: 'A library must not import app code.' },
            { group: ['@shared-ui', '@shared-ui/**'], message: 'shared-services must not import shared-ui.' },
          ],
        },
      ],
    },
  },
  {
    // Apps never import each other (web <-> mobile <-> desktop). They share code through libs/.
    files: ['apps/web/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/apps/mobile/**', '**/apps/desktop/**', '@mobile-*', '@desktop-*'], message: 'The web app must not import another app. Move shared code into libs/.' }] },
      ],
    },
  },
  {
    files: ['apps/mobile/**/*.ts', 'apps/desktop/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/apps/web/**', '@web-*', '@web-*/**'], message: 'A native app must not import the web app. Move shared code into libs/.' }] },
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
