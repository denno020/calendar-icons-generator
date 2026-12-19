import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';
import { BANNED_PACKAGES } from './scripts/banned-packages.ts';

export default defineConfig({
  // Tailwind is here only for the vendored shadcn/Kokonut components (ADR-014).
  plugins: [react(), tailwindcss(), cloudflare()],
  resolve: {
    // Must match "paths" in tsconfig.json (WS0-04).
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  build: {
    rolldownOptions: {
      input: { landing: 'index.html', designer: 'use/index.html' }
    }
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: [
            'src/domain/**/*.test.ts',
            'src/store/**/*.test.ts',
            'src/utils/**/*.test.ts',
            'src/render/**/*.node.test.ts',
            'scripts/**/*.test.ts'
          ],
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
    '*': 'vp check --fix'
  }
});
