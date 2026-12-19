// Typed CSS-module class names (ADR-014, WS0-10).
//
// Writes `X.module.css.d.ts` next to every `X.module.css` in src/ and tests/, so `classes.missing` is a type error.
// The class names come from Lightning CSS, the compiler Vite itself uses for CSS Modules, so the types always match
// what the build exports. The generated files are committed: `vp check` then works in a fresh worktree with no
// generation step. Without its `.d.ts`, a module silently falls back to Vite's ambient `string | undefined` typing.
//
//   node scripts/css-module-types.ts              regenerate every declaration and delete orphans
//   node scripts/css-module-types.ts <file.css>…  regenerate the given modules
//   … --stage <file.css>…                         and `git add` their declarations (the pre-commit hook does this)
//   node scripts/css-module-types.ts --check      exit 1 if any declaration is missing, stale or orphaned (CI)
//
// `cssModuleTypes()` is the dev-server plugin (vite.config.ts): it rewrites a declaration whenever its module changes.
//
// Imports only Node built-ins and lightningcss (plus erased type imports), so bare `node` runs it.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'lightningcss';
import type { Plugin } from 'vite-plus';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SCAN_DIRS = ['src', 'tests'];
const MODULE_SUFFIX = '.module.css';
const DECLARATION_SUFFIX = '.d.ts';
// ADR-014: class names are camelCase in CSS, with no localsConvention transform.
const CAMEL_CASE = /^[a-z][a-zA-Z0-9]*$/;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

export type Declaration = { readonly text: string; readonly errors: readonly string[] };

/** The `.d.ts` text for one CSS module, plus any class names that break the camelCase rule. */
export const declarationFor = (cssPath: string, css: string): Declaration => {
  const { exports } = transform({
    filename: relative(ROOT, cssPath),
    code: Buffer.from(css),
    cssModules: true
  });
  const names = Object.keys(exports ?? {}).sort();
  const errors = names
    .filter((name) => !CAMEL_CASE.test(name))
    .map((name) => `${relative(ROOT, cssPath)}: ".${name}" isn't camelCase (ADR-014)`);
  const source = relative(ROOT, cssPath).split('/').at(-1);
  const body =
    names.length === 0
      ? 'declare const classes: Readonly<Record<never, string>>;'
      : `declare const classes: {\n${names.map((name) => `  readonly ${IDENTIFIER.test(name) ? name : `'${name}'`}: string;`).join('\n')}\n};`;
  return {
    text: `// Generated from ${source} by scripts/css-module-types.ts. Don't edit it: save the CSS or run \`pnpm css-types\`.\n${body}\nexport default classes;\n`,
    errors
  };
};

const walk = (dir: string, found: string[]): string[] => {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, found);
    else found.push(path);
  }
  return found;
};

const allFiles = (): string[] => SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir), []));

type Outcome = { readonly written: string[]; readonly problems: string[] };

/** Regenerates (or, with `check`, only compares) the declarations for `cssPaths`. */
export const syncDeclarations = (cssPaths: readonly string[], check: boolean): Outcome => {
  const written: string[] = [];
  const problems: string[] = [];
  for (const cssPath of cssPaths) {
    const target = `${cssPath}${DECLARATION_SUFFIX}`;
    const { text, errors } = declarationFor(cssPath, readFileSync(cssPath, 'utf8'));
    problems.push(...errors);
    const current = existsSync(target) ? readFileSync(target, 'utf8') : null;
    if (current === text) continue;
    if (check) {
      problems.push(`${relative(ROOT, target)} is ${current === null ? 'missing' : 'out of date'}`);
    } else {
      writeFileSync(target, text);
      written.push(relative(ROOT, target));
    }
  }
  return { written, problems };
};

/** Declarations whose CSS module no longer exists. */
const orphans = (files: readonly string[]): string[] =>
  files.filter(
    (file) =>
      file.endsWith(`${MODULE_SUFFIX}${DECLARATION_SUFFIX}`) &&
      !existsSync(file.slice(0, -DECLARATION_SUFFIX.length))
  );

/** Vite dev-server plugin: keeps each declaration in step with its module while you edit. */
export const cssModuleTypes = (): Plugin => ({
  name: 'cig:css-module-types',
  apply: 'serve',
  configureServer(server) {
    const update = (path: string) => {
      if (!path.endsWith(MODULE_SUFFIX)) return;
      try {
        const { problems } = syncDeclarations([path], false);
        for (const problem of problems) console.warn(`[css-module-types] ${problem}`);
      } catch (error) {
        // A half-typed rule fails to parse. The next save regenerates it, and Vite reports the CSS error itself.
        console.warn(`[css-module-types] ${relative(ROOT, path)}: ${String(error)}`);
      }
    };
    server.watcher.on('add', update);
    server.watcher.on('change', update);
    server.watcher.on('unlink', (path) => {
      const target = `${path}${DECLARATION_SUFFIX}`;
      if (path.endsWith(MODULE_SUFFIX) && existsSync(target)) rmSync(target);
    });
  }
});

const main = (args: readonly string[]): number => {
  const check = args.includes('--check');
  const stage = args.includes('--stage');
  const explicit = args.filter((arg) => !arg.startsWith('--')).map((arg) => resolve(arg));
  const files = allFiles();
  const modules =
    explicit.length > 0 ? explicit : files.filter((file) => file.endsWith(MODULE_SUFFIX));
  const { written, problems } = syncDeclarations(modules, check);
  if (explicit.length === 0) {
    for (const orphan of orphans(files)) {
      if (check) problems.push(`${relative(ROOT, orphan)} has no CSS module`);
      else {
        rmSync(orphan);
        written.push(`${relative(ROOT, orphan)} (deleted)`);
      }
    }
  }
  if (stage && explicit.length > 0) {
    // vp staged only re-adds files that were staged already, so a new or changed declaration is added here.
    execFileSync('git', ['add', '--', ...explicit.map((file) => `${file}${DECLARATION_SUFFIX}`)], {
      cwd: ROOT
    });
  }
  for (const file of written) console.log(`css-module-types: wrote ${file}`);
  for (const problem of problems) console.error(`css-module-types: ${problem}`);
  if (check && problems.length > 0) console.error('Run `pnpm css-types` and commit the result.');
  return problems.length > 0 ? 1 : 0;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
