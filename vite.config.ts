import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Must match "paths" in tsconfig.json (WS0-04).
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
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
    ignorePatterns: ['dist/**'],
    plugins: ['oxc', 'typescript', 'react', 'import'],
    options: { typeAware: true, typeCheck: true },
    rules: {
      'import/no-cycle': 'error'
    }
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
  }
});
