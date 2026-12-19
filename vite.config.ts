import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';
import { BANNED_PACKAGES } from './scripts/banned-packages.ts';
import { cssModuleTypes } from './scripts/css-module-types.ts';

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
) as {
  version: string;
};

export default defineConfig({
  // Tailwind is here only for the vendored shadcn/Kokonut components (ADR-014).
  // cssModuleTypes rewrites X.module.css.d.ts when a CSS module changes in dev (ADR-014, WS0-10).
  plugins: [react(), tailwindcss(), cloudflare(), cssModuleTypes()],
  // src/config/app-config.ts reads it (declared in src/config/env.d.ts).
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: {
    // Must match "paths" in tsconfig.json (WS0-04).
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  optimizeDeps: {
    // Pre-bundle the runtime packages up front. Otherwise the first browser-test run on a cold cache (CI) discovers them
    // one by one and reloads mid-run, which Vitest warns can make tests flaky.
    include: [
      'class-variance-authority',
      'client-zip',
      'clsx',
      'cmdk',
      'cn',
      'lucide-react',
      'motion/react',
      'radix-ui',
      'react-colorful',
      'react-dom/client',
      'sonner',
      'zustand'
    ]
  },
  css: {
    // ADR-014: Lightning CSS compiles CSS Modules (and lowers nesting). The pattern must stay fixed so the prerendered HTML
    // and the client bundle agree. `[hash]` is taken from the path relative to the project root, so it's the same on every machine.
    transformer: 'lightningcss',
    lightningcss: { cssModules: { pattern: '[name]_[local]_[hash]' } }
  },
  build: {
    cssMinify: 'lightningcss',
    rolldownOptions: {
      // ADR-001: one HTML entry per page type. The change-log template has no script, so its pages ship no JS.
      input: { landing: 'index.html', designer: 'use/index.html', updates: 'updates/index.html' }
    }
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          // Every .ts test runs in Node unless it's named *.browser.test.ts (canvas, DOM, Intl as browsers ship it).
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
          exclude: ['**/*.browser.test.ts', 'scripts/orchestrator/**']
        }
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: [
            'src/**/*.test.tsx',
            'src/**/*.browser.test.ts',
            'tests/contracts/**/*.test.{ts,tsx}',
            'tests/css-modules/**/*.test.tsx',
            'tests/legacy-oracle/**/*.test.ts'
          ],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }]
          }
        }
      }
    ]
  },
  lint: {
    plugins: ['oxc', 'typescript', 'react', 'import', 'unicorn'],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    categories: { correctness: 'error' },
    ignorePatterns: ['dist/**', 'tests/legacy-oracle/**/*.legacy.js'],
    options: { typeAware: true, typeCheck: true },
    rules: {
      // ADR-013
      'import/no-cycle': 'error',
      'react/rules-of-hooks': 'error',
      'react/exhaustive-deps': 'error',
      'react/only-export-components': ['error', { allowConstantExport: true }],
      'typescript/no-explicit-any': 'error',
      'typescript/consistent-type-imports': 'error',
      'typescript/no-floating-promises': 'error',
      'typescript/no-misused-promises': 'error',
      // Off: it assumes every `.slice()` returns an array, and its autofix (run by `vp check --fix` and the pre-commit hook)
      // rewrote `[...typedArray.slice()]` and `[...string.slice()]` into code that doesn't type-check (WS0-13).
      'unicorn/no-useless-spread': 'off',
      // Vitest APIs come from vite-plus/test, never from vitest (CLAUDE.md traps).
      'vite-plus/prefer-vite-plus-imports': 'error',
      // ADR-008: anything outside the current folder goes through @/, never ../
      'import/no-relative-parent-imports': 'error',
      // 09 §5: packages we deliberately don't use
      'no-restricted-imports': [
        'error',
        {
          paths: BANNED_PACKAGES.map(({ name, reason }) => ({ name, message: reason })),
          patterns: BANNED_PACKAGES.map(({ name, reason }) => ({
            group: [`${name}/**`],
            message: reason
          }))
        }
      ]
    },
    overrides: [
      {
        // The frozen legacy oracle is the one place moment may be imported (OQ-11).
        files: ['tests/legacy-oracle/**'],
        rules: { 'no-restricted-imports': 'off' }
      },
      {
        // Vendored shadcn/Kokonut files keep their upstream shape (ADR-003).
        files: ['src/components/ui/**', 'src/components/kokonutui/**'],
        rules: { 'react/only-export-components': 'off' }
      },
      {
        // Human-owned and not edited by agents. These warn on deliberate String() calls.
        files: ['scripts/orchestrator/**'],
        rules: { 'typescript/no-base-to-string': 'off' }
      }
    ]
  },
  fmt: {
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'none',
    ignorePatterns: [
      'dist/**',
      'docs/**',
      'CONTEXT.md',
      'public/**',
      'pnpm-lock.yaml',
      'scripts/orchestrator/**',
      'src/components/ui/**',
      'src/components/kokonutui/**',
      'tests/legacy-oracle/**/*.legacy.js'
    ]
  },
  staged: {
    // Regenerate the typed class names of staged CSS modules and stage them, before the check type-checks them.
    '*.module.css': (files: readonly string[]) =>
      `node scripts/css-module-types.ts --stage ${files.join(' ')}`,
    '*': 'vp check --fix'
  }
});
