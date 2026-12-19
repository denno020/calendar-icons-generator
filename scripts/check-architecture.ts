// The architecture check (ADR-008, ADR-013, ADR-014, 04 §2; WS0-15). CI and the orchestrator run it after `vp check`:
//
//   node scripts/check-architecture.ts [root]     exit 1 and list every violation, or print a one-line summary
//
// Rules (the ids appear in the output):
//   barrel            1. `index.ts` only in a component folder X/ that has X.tsx, and it only re-exports
//   component-export  2. a component is X/X.tsx (PascalCase) and default-exports the `const X` arrow function, once
//   default-export    3. every other module in src/ uses named exports only
//   css-module        4. X.module.css belongs to X.tsx: it sits next to it and only X.tsx (or its tests) import it.
//                        The only global CSS is src/styles/globals.css and theme.css
//   class-name        5. no string literal in a `className` outside src/components/{ui,kokonutui}: use `classes.x` (+ clsx)
//   parent-import     6. no `../` anywhere in src/, tests/, scripts/ or build/: go through `@/`
//   deep-import       7. nothing outside a component folder reaches into it: import the folder (its barrel), not its files
//   boundary          8. the layer rules of 04 §2, including which npm packages each layer may use (not for tests)
//   banned-package    9. no 09 §5 package in src/, and none in package.json except `moment` as a devDependency (OQ-11)
//
// Vendored shadcn/Kokonut files (src/components/{ui,kokonutui}) are exempt from rules 1–5. scripts/orchestrator/ is
// the human's (10 §7): only rule 6 applies to scripts/ and build/, and the orchestrator passes it. The parsing is deliberately simple (comments
// stripped, then regular expressions over import/export statements), which is enough for code Oxfmt has formatted.
//
// Imports only Node built-ins and ./ siblings, so bare `node` runs it (Node strips the types).

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BANNED_PACKAGES, bannedPackageFor } from './banned-packages.ts';

export type RuleId =
  | 'barrel'
  | 'component-export'
  | 'default-export'
  | 'css-module'
  | 'class-name'
  | 'parent-import'
  | 'deep-import'
  | 'boundary'
  | 'banned-package';

export type Violation = {
  readonly rule: RuleId;
  /** Relative to the checked root, with `/` separators. */
  readonly file: string;
  readonly line: number;
  readonly message: string;
};

type Import = {
  readonly specifier: string;
  readonly line: number;
  readonly typeOnly: boolean;
  readonly dynamic: boolean;
};

const CODE_FILE = /\.(?:ts|tsx|js|jsx|mts|mjs)$/;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage']);
const VENDORED = ['src/components/ui/', 'src/components/kokonutui/'];
const GLOBAL_CSS = new Set(['src/styles/globals.css', 'src/styles/theme.css']);
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;

// ---------------------------------------------------------------------------------------------------------------
// Layers (04 §2)

/** The layers each layer may import through `@/`. Entries are the composition root and may import anything. */
const ALLOWED_LAYERS: Readonly<Record<string, readonly string[]>> = {
  domain: ['domain'],
  utils: ['utils'],
  render: ['render', 'domain', 'utils'],
  platform: ['platform', 'domain', 'utils'],
  store: ['store', 'domain', 'platform', 'utils'],
  hooks: ['hooks', 'domain', 'store', 'platform', 'utils'],
  'components/shared': ['components/shared', 'components/ui', 'components/kokonutui', 'lib'],
  'components/ui': ['components/ui', 'components/kokonutui', 'lib', 'hooks'],
  'components/kokonutui': ['components/kokonutui', 'components/ui', 'lib', 'hooks'],
  lib: ['lib'],
  config: ['config'],
  features: [
    'features',
    'hooks',
    'store',
    'render',
    'platform',
    'domain',
    'utils',
    'config',
    'components/shared',
    'components/ui',
    'components/kokonutui'
  ],
  marketing: [
    'marketing',
    'platform',
    'config',
    'utils',
    'components/shared',
    'components/ui',
    'components/kokonutui'
  ]
};

/** Narrower exceptions to the table above. */
const MARKETING_PLATFORM = ['platform/analytics/', 'platform/mailchimp/', 'platform/ads/'];

/** The npm packages a layer may use, where 04 §2 restricts them. Absent = any package that isn't banned. */
const ALLOWED_PACKAGES: Readonly<Record<string, readonly string[]>> = {
  domain: [],
  utils: [],
  render: ['client-zip'],
  store: ['zustand'],
  'components/shared': ['react', 'react-dom', 'react-colorful', 'lucide-react', 'clsx']
};

/** Packages a layer must not use even though it has no allowlist. */
const FORBIDDEN_PACKAGES: Readonly<Record<string, readonly string[]>> = {
  platform: ['react', 'react-dom']
};

/** Packages a layer may only load lazily, with `import()` (ADR-007, ADR-010). */
const DYNAMIC_ONLY: Readonly<Record<string, readonly string[]>> = {
  render: ['client-zip'],
  platform: ['@sentry/browser']
};

const layerOf = (file: string): string | undefined => {
  const [root, first, second] = file.split('/');
  if (root !== 'src' || first === undefined) return undefined;
  if (first === 'components' && second !== undefined) return `components/${second}`;
  return first;
};

// ---------------------------------------------------------------------------------------------------------------
// Parsing

/** Blanks out comments (keeping line breaks, so line numbers stay right). Strings and template literals are kept. */
export const stripComments = (source: string): string => {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const char = source[i] ?? '';
    const next = source[i + 1] ?? '';
    if (char === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
    } else if (char === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += source.slice(i, stop).replaceAll(/[^\n]/g, ' ');
      i = stop;
    } else if (char === "'" || char === '"' || char === '`') {
      let j = i + 1;
      while (j < source.length && source[j] !== char) {
        if (source[j] === '\\') j += 1;
        if (char !== '`' && source[j] === '\n') break;
        j += 1;
      }
      out += source.slice(i, j + 1);
      i = j + 1;
    } else {
      out += char;
      i += 1;
    }
  }
  return out;
};

const lineAt = (code: string, index: number): number => code.slice(0, index).split('\n').length;

/** Every module specifier in `code` (comments already stripped). */
export const findImports = (code: string): Import[] => {
  const found: Import[] = [];
  const add = (match: RegExpExecArray, specifier: string, typeOnly: boolean, dynamic: boolean) => {
    found.push({
      specifier,
      line: lineAt(code, match.index + match[0].lastIndexOf(specifier)),
      typeOnly,
      dynamic
    });
  };
  // import x from '…' · import type { X } from '…' · export { x } from '…' · export * from '…'
  for (const match of code.matchAll(
    /(?:^|[;\n])\s*(import|export)\s+(type\s+)?([^;'"]*?)\s*from\s*(['"])([^'"\n]+)\4/g
  )) {
    const clause = match[3] ?? '';
    const inlineTypesOnly =
      /^\{[^}]*\}$/.test(clause.trim()) &&
      clause
        .replaceAll(/[{}]/g, '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .every((part) => part.startsWith('type '));
    add(match, match[5] ?? '', Boolean(match[2]) || inlineTypesOnly, false);
  }
  // import '…' (side effects, e.g. CSS)
  for (const match of code.matchAll(/(?:^|[;\n])\s*import\s*(['"])([^'"\n]+)\1/g)) {
    add(match, match[2] ?? '', false, false);
  }
  // import('…')
  for (const match of code.matchAll(/\bimport\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g)) {
    add(match, match[2] ?? '', false, true);
  }
  return found;
};

const DEFAULT_EXPORT = /(?:^|[;\n])\s*export\s+default\b|\bexport\s*\{[^}]*\bdefault\b[^}]*\}/g;

const defaultExportLines = (code: string): number[] =>
  [...code.matchAll(DEFAULT_EXPORT)].map((match) =>
    lineAt(code, match.index + match[0].indexOf('export'))
  );

/** `@scope/name/sub` → `@scope/name`; `name/sub` → `name`. */
const packageOf = (specifier: string): string => {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : (parts[0] ?? specifier);
};

// ---------------------------------------------------------------------------------------------------------------
// Files

const walk = (root: string, dir: string, found: string[]): string[] => {
  const absolute = join(root, dir);
  if (!existsSync(absolute)) return found;
  for (const entry of readdirSync(absolute, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(root, path, found);
    else found.push(path);
  }
  return found;
};

const isVendored = (file: string): boolean => VENDORED.some((prefix) => file.startsWith(prefix));
const isTest = (file: string): boolean => /\.test\.(?:ts|tsx)$/.test(file);
const stem = (file: string): string => posix.basename(file).replace(/\..*$/, '');

/** A folder `X/` holding `X.tsx`. */
const isComponentFolder = (root: string, dir: string): boolean =>
  PASCAL_CASE.test(posix.basename(dir)) &&
  existsSync(join(root, dir, `${posix.basename(dir)}.tsx`));

/** `X/X.tsx` with X in PascalCase, outside the vendored folders. */
const isComponentFile = (file: string): boolean =>
  file.endsWith('.tsx') &&
  !isTest(file) &&
  PASCAL_CASE.test(stem(file)) &&
  posix.basename(posix.dirname(file)) === stem(file);

/** Where an `@/` or relative specifier points, relative to the root (no extension resolution). */
const targetOf = (file: string, specifier: string): string | undefined => {
  const path = specifier.split('?')[0] ?? specifier;
  if (path.startsWith('@/')) return `src/${path.slice(2)}`;
  if (path.startsWith('./') || path.startsWith('../')) return posix.join(posix.dirname(file), path);
  return undefined;
};

// ---------------------------------------------------------------------------------------------------------------
// Rules

/** Runs every rule over the project at `root` and returns the violations, sorted by file and line. */
export const checkArchitecture = (root: string): Violation[] => {
  const violations: Violation[] = [];
  const report = (rule: RuleId, file: string, line: number, message: string) => {
    violations.push({ rule, file, line, message });
  };

  const srcFiles = walk(root, 'src', []);
  const codeFiles = [
    ...srcFiles,
    ...walk(root, 'tests', []),
    ...walk(root, 'scripts', []),
    ...walk(root, 'build', [])
  ].filter((file) => CODE_FILE.test(file) && !file.endsWith('.legacy.js'));

  for (const file of srcFiles) {
    if (file.endsWith('.css') && !file.endsWith('.module.css') && !GLOBAL_CSS.has(file)) {
      report(
        'css-module',
        file,
        1,
        'no global CSS outside src/styles: give the component an X.module.css (ADR-014)'
      );
    }
    if (file.endsWith('.module.css') && !isVendored(file)) {
      const component = `${posix.dirname(file)}/${posix.basename(file, '.module.css')}.tsx`;
      if (!existsSync(join(root, component))) {
        report(
          'css-module',
          file,
          1,
          `a CSS module belongs to one component: expected ${component} next to it (ADR-014)`
        );
      }
    }
  }

  for (const file of codeFiles) {
    const code = stripComments(readFileSync(join(root, file), 'utf8'));
    const imports = findImports(code);
    const inSrc = file.startsWith('src/');
    const toolingOnly = file.startsWith('scripts/') || file.startsWith('build/');
    const vendored = isVendored(file);

    // 6. no ../ anywhere
    for (const { specifier, line } of imports) {
      if (
        (specifier.startsWith('.') && specifier.split('/').includes('..')) ||
        specifier === '..'
      ) {
        report(
          'parent-import',
          file,
          line,
          `"${specifier}": import from outside this folder with @/ (ADR-008)`
        );
      }
    }
    if (toolingOnly) continue;

    // 7. no reaching into another component folder
    for (const { specifier, line } of imports) {
      const target = targetOf(file, specifier);
      if (!target?.startsWith('src/')) continue;
      const parts = target.split('/');
      for (let depth = 2; depth < parts.length; depth += 1) {
        const folder = parts.slice(0, depth).join('/');
        if (isComponentFolder(root, folder) && !file.startsWith(`${folder}/`)) {
          report(
            'deep-import',
            file,
            line,
            `"${specifier}" reaches inside the component folder ${folder}: import "@/${folder.slice(4)}" instead (04 §2.1)`
          );
          break;
        }
      }
    }

    // 4. CSS modules are imported only by their own component (or its tests)
    for (const { specifier, line } of imports) {
      if (!specifier.endsWith('.module.css')) continue;
      const target = targetOf(file, specifier);
      const owner = posix.basename(specifier, '.module.css');
      const sameFolder = target !== undefined && posix.dirname(target) === posix.dirname(file);
      const ownFile = stem(file) === owner && (isComponentFile(file) || isTest(file));
      if (!sameFolder || !ownFile) {
        report(
          'css-module',
          file,
          line,
          `"${specifier}" belongs to ${owner}.tsx: only it may import it (ADR-014)`
        );
      }
    }

    if (!inSrc) continue;
    const layer = layerOf(file);

    // 9. banned packages
    for (const { specifier, line } of imports) {
      const banned = bannedPackageFor(specifier);
      if (banned) report('banned-package', file, line, `"${specifier}": ${banned.reason} (09 §5)`);
    }

    // 8. layer boundaries (tests may wire layers together, and import test tooling and global CSS)
    for (const { specifier, line, typeOnly, dynamic } of imports) {
      if (layer === undefined || layer === 'entries' || layer === 'styles' || isTest(file)) break;
      if (specifier.startsWith('node:')) {
        report(
          'boundary',
          file,
          line,
          `"${specifier}": src/ runs in the browser, so no Node built-ins`
        );
        continue;
      }
      const target = targetOf(file, specifier);
      if (target === undefined) {
        const pkg = packageOf(specifier);
        const allowed = ALLOWED_PACKAGES[layer];
        if (bannedPackageFor(specifier) || vendored) continue;
        if (allowed !== undefined && !allowed.includes(pkg)) {
          report('boundary', file, line, `${layer}/ may not use the package "${pkg}" (04 §2)`);
        } else if (FORBIDDEN_PACKAGES[layer]?.includes(pkg)) {
          report('boundary', file, line, `${layer}/ may not use "${pkg}" (04 §2)`);
        } else if (DYNAMIC_ONLY[layer]?.includes(pkg) && !dynamic) {
          report(
            'boundary',
            file,
            line,
            `${layer}/ loads "${pkg}" lazily: use import('${pkg}') (ADR-007)`
          );
        }
        continue;
      }
      if (!target.startsWith('src/')) continue;
      const targetLayer = layerOf(target);
      if (targetLayer === undefined || targetLayer === layer) continue;
      if (targetLayer === 'styles') {
        report(
          'boundary',
          file,
          line,
          'only entries import global CSS; components use their own X.module.css'
        );
        continue;
      }
      const allowedLayers = ALLOWED_LAYERS[layer] ?? [];
      const typeException =
        typeOnly &&
        ((layer === 'store' && target === 'src/render/types') ||
          (layer === 'components/shared' && targetLayer === 'domain'));
      const narrowed =
        layer === 'marketing' &&
        targetLayer === 'platform' &&
        !MARKETING_PLATFORM.some((prefix) => `${target}/`.startsWith(`src/${prefix}`));
      if ((!allowedLayers.includes(targetLayer) && !typeException) || narrowed) {
        report(
          'boundary',
          file,
          line,
          `${layer}/ may not import ${targetLayer}/ ("${specifier}", 04 §2)`
        );
      }
    }

    if (vendored) continue;
    const isBarrel = /^index\.(?:ts|tsx|js|jsx)$/.test(posix.basename(file));

    // 1. barrels
    if (isBarrel) {
      const folder = posix.dirname(file);
      if (!isComponentFolder(root, folder) || !file.endsWith('.ts')) {
        report(
          'barrel',
          file,
          1,
          `index.ts only belongs in a component folder X/ with X.tsx (ADR-008): import modules by file`
        );
      }
      const leftover = code
        .replaceAll(
          /export\s+(?:type\s+)?(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?)\s*from\s*(['"])[^'"\n]+\1\s*;?/g,
          ''
        )
        .trim();
      if (leftover !== '')
        report(
          'barrel',
          file,
          1,
          'a component barrel only re-exports: `export { default } from "./X"`'
        );
      continue;
    }

    // 2. components
    if (file.endsWith('.tsx') && !isTest(file) && layer !== 'entries') {
      const name = stem(file);
      if (!isComponentFile(file)) {
        report(
          'component-export',
          file,
          1,
          'a component lives in its own folder: X/X.tsx, X in PascalCase, with an index.ts (ADR-008)'
        );
        continue;
      }
      const defaults = defaultExportLines(code);
      const exportsName = new RegExp(
        `(?:^|[;\\n])\\s*export\\s+default\\s+${name}\\s*;?\\s*(?:$|\\n)`
      ).test(code);
      const declaresArrow = new RegExp(
        `(?:^|\\n)const\\s+${name}\\s*(?::[^=]+)?=\\s*(?:<[^>]*>\\s*)?\\(`
      ).test(code);
      if (defaults.length !== 1 || !exportsName || !declaresArrow) {
        report(
          'component-export',
          file,
          defaults[1] ?? defaults[0] ?? 1,
          `default-export exactly one component: \`const ${name} = (…) => …\` and \`export default ${name};\` (ADR-008)`
        );
      }
    } else if (!isTest(file) && !file.endsWith('.module.css.d.ts')) {
      // 3. everything else: named exports only
      for (const line of defaultExportLines(code)) {
        report(
          'default-export',
          file,
          line,
          'only components default-export: use a named export (ADR-008)'
        );
      }
    }

    // 5. class names come from CSS modules
    if (file.endsWith('.tsx')) {
      for (const match of code.matchAll(/\bclassName\s*=\s*/g)) {
        const start = match.index + match[0].length;
        const opener = code[start];
        let expression = opener === '{' ? '' : (opener ?? '');
        if (opener === '{') {
          let depth = 0;
          for (let i = start; i < code.length; i += 1) {
            const char = code[i];
            if (char === '{') depth += 1;
            if (char === '}') depth -= 1;
            expression += char;
            if (depth === 0) break;
          }
        }
        if (/['"`]/.test(expression)) {
          report(
            'class-name',
            file,
            lineAt(code, match.index),
            'no string class names outside src/components/{ui,kokonutui}: use classes.x from X.module.css, joined with clsx (ADR-014)'
          );
        }
      }
    }
  }

  // 9. package.json: no banned package as a direct dependency, except moment for the oracle (OQ-11)
  const manifestPath = join(root, 'package.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
    for (const field of [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies'
    ]) {
      const deps = manifest[field];
      if (typeof deps !== 'object' || deps === null) continue;
      for (const name of Object.keys(deps)) {
        const banned = BANNED_PACKAGES.find(
          (entry) => entry.name === name || name.startsWith(`${entry.name}/`)
        );
        if (banned && !(name === 'moment' && field === 'devDependencies')) {
          report(
            'banned-package',
            'package.json',
            1,
            `${field} has "${name}": ${banned.reason} (09 §5)`
          );
        }
      }
    }
  }

  return violations.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
};

const main = (args: readonly string[]): number => {
  const root = resolve(args[0] ?? join(posix.dirname(fileURLToPath(import.meta.url)), '..'));
  const violations = checkArchitecture(root);
  for (const { rule, file, line, message } of violations) {
    console.error(`${file}:${line}  ${rule}  ${message}`);
  }
  if (violations.length > 0) {
    console.error(`check-architecture: ${violations.length} violation(s)`);
    return 1;
  }
  console.log('check-architecture: OK');
  return 0;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
