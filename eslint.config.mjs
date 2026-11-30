// @ts-check
/**
 * One lint configuration for every project (architecture §6.4).
 * Module boundaries are enforced in two layers: pnpm only resolves packages a project declares, and
 * tools/scripts/check-boundaries.mjs checks those declarations against the projects' Nx tags. The rules
 * below catch what package resolution cannot see: relative imports that escape a project, and imports
 * of another package's internal files.
 */
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const crossProject = [
  { regex: '^@tatv/[^/]+/(src|lib|dist)(/|$)', message: "Import a library through its package entry ('@tatv/<name>'), never its files." },
  { regex: '^(\\.\\./)+(apps|remotes|libs|tools)/', message: 'Projects never import each other’s files; depend on the package instead.' },
  { regex: '^(\\.\\./){2,}[^.]', message: 'Do not reach outside the project with relative imports; depend on the package instead.' },
];

export default defineConfig(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/.nx/**', 'e2e/test-results/**', 'e2e/playwright-report/**'] },
  tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      'no-restricted-imports': ['error', { patterns: crossProject }],
    },
  },
  {
    // Build and test configuration may use the shared tooling under tools/.
    files: ['**/vite.config.ts', '**/vitest.config.ts', 'tools/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
);
