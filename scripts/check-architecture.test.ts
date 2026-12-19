// WS0-15: each rule of scripts/check-architecture.ts has a fixture that breaks it. Fixtures are throwaway projects in
// the OS temp dir, written line by line, so no committed file breaks the rules on purpose.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { checkArchitecture } from './check-architecture.ts';

type Files = Readonly<Record<string, readonly string[]>>;

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const project = (files: Files): string => {
  const root = mkdtempSync(join(tmpdir(), 'check-architecture-'));
  roots.push(root);
  for (const [file, lines] of Object.entries(files)) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), `${lines.join('\n')}\n`);
  }
  return root;
};

/** `rule file:line` for every violation, so a failure shows exactly what fired. */
const violations = (files: Files): string[] =>
  checkArchitecture(project({ ...VALID, ...files })).map(
    ({ rule, file, line }) => `${rule} ${file}:${line}`
  );

/** A small project that follows every rule. Each test adds or overrides files to break one. */
const VALID: Files = {
  'src/components/shared/Swatch/Swatch.tsx': [
    "import type { HexColor } from '@/domain/design/types';",
    "import classes from './Swatch.module.css';",
    '',
    'export type SwatchProps = { readonly color: HexColor };',
    '',
    'const Swatch = ({ color }: SwatchProps) => <span className={classes.root}>{color}</span>;',
    '',
    'export default Swatch;'
  ],
  'src/components/shared/Swatch/Swatch.module.css': ['.root { color: red; }'],
  'src/components/shared/Swatch/Swatch.test.tsx': ["import Swatch from './Swatch';"],
  'src/components/shared/Swatch/index.ts': [
    "export { default } from './Swatch';",
    "export type { SwatchProps } from './Swatch';"
  ],
  'src/components/ui/button.tsx': [
    'export function Button() {',
    '  return <button className="inline-flex" />',
    '}'
  ],
  'src/domain/design/types.ts': ['export type HexColor = `#${string}`;'],
  'src/render/types.ts': ['export type GenerateProgress = { readonly done: number };'],
  'src/render/generate-pack.ts': [
    'export const generatePack = async () => {',
    "  const { downloadZip } = await import('client-zip');",
    '  return downloadZip;',
    '};'
  ],
  'src/store/generation/types.ts': [
    "import type { GenerateProgress } from '@/render/types';",
    '',
    'export type GenerationState = { readonly progress: GenerateProgress | null };'
  ],
  'src/features/generate/GenerateButton/GenerateButton.tsx': [
    "import Swatch from '@/components/shared/Swatch';",
    "import { generatePack } from '@/render/generate-pack';",
    '',
    'const GenerateButton = () => <Swatch color="#000000" />;',
    '',
    'export default GenerateButton;'
  ],
  'src/features/generate/GenerateButton/index.ts': ["export { default } from './GenerateButton';"],
  'src/entries/designer.client.tsx': ["import '@/styles/globals.css';"],
  'src/styles/globals.css': ['@import "./theme.css";'],
  'tests/e2e/smoke.test.ts': ["import { generatePack } from '@/render/generate-pack';"],
  'scripts/orchestrator/plan.ts': [
    "import { run } from './engine.ts';",
    'export const plan = run;'
  ],
  'package.json': ['{ "devDependencies": { "moment": "2.26.0" } }']
};

describe('check-architecture', () => {
  it('passes a project that follows every rule', () => {
    expect(violations({})).toEqual([]);
  });

  it('passes this repository', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..');
    expect(checkArchitecture(root)).toEqual([]);
  });

  it('1 barrel: index.ts only in a component folder, and only re-exports', () => {
    expect(
      violations({
        'src/hooks/index.ts': ["export { useThing } from './useThing';"],
        'src/components/shared/Swatch/index.ts': [
          "export { default } from './Swatch';",
          'export const extra = 1;'
        ]
      })
    ).toEqual(['barrel src/components/shared/Swatch/index.ts:1', 'barrel src/hooks/index.ts:1']);
  });

  it('2 component-export: X/X.tsx default-exports the const X arrow function', () => {
    expect(
      violations({
        'src/features/generate/GenerateButton/GenerateButton.tsx': [
          'export default function GenerateButton() {',
          '  return null;',
          '}'
        ],
        'src/features/generate/helpers.tsx': ['export const Helper = () => null;']
      })
    ).toEqual([
      'component-export src/features/generate/GenerateButton/GenerateButton.tsx:1',
      'component-export src/features/generate/helpers.tsx:1'
    ]);
  });

  it('3 default-export: other modules use named exports', () => {
    expect(
      violations({
        'src/utils/clamp.ts': ['const clamp = (n: number) => n;', '', 'export default clamp;'],
        'src/hooks/useThing.ts': ['const useThing = () => 1;', 'export { useThing as default };']
      })
    ).toEqual(['default-export src/hooks/useThing.ts:2', 'default-export src/utils/clamp.ts:3']);
  });

  it('4 css-module: a module belongs to its component, and there is no other global CSS', () => {
    expect(
      violations({
        'src/features/generate/shared.module.css': ['.a { color: red; }'],
        'src/features/generate/reset.css': ['* { margin: 0; }'],
        'src/features/generate/GenerateButton/GenerateButton.tsx': [
          "import classes from '@/components/shared/Swatch/Swatch.module.css';",
          '',
          'const GenerateButton = () => <span className={classes.root} />;',
          '',
          'export default GenerateButton;'
        ]
      })
    ).toEqual([
      'deep-import src/features/generate/GenerateButton/GenerateButton.tsx:1',
      'css-module src/features/generate/GenerateButton/GenerateButton.tsx:1',
      'css-module src/features/generate/reset.css:1',
      'css-module src/features/generate/shared.module.css:1'
    ]);
  });

  it('5 class-name: no string class names outside the vendored folders', () => {
    expect(
      violations({
        'src/components/shared/Swatch/Swatch.tsx': [
          "import clsx from 'clsx';",
          "import classes from './Swatch.module.css';",
          '',
          'const Swatch = () => (',
          '  <div className="wrapper">',
          "    <span className={clsx(classes.root, 'px-2')} />",
          '  </div>',
          ');',
          '',
          'export default Swatch;'
        ]
      })
    ).toEqual([
      'class-name src/components/shared/Swatch/Swatch.tsx:5',
      'class-name src/components/shared/Swatch/Swatch.tsx:6'
    ]);
  });

  it('6 parent-import: no ../ in src, tests or scripts', () => {
    expect(
      violations({
        'src/domain/design/codec.ts': ["import type { HexColor } from '../design/types';"],
        'tests/e2e/smoke.test.ts': [
          "import { generatePack } from '../../src/render/generate-pack';"
        ],
        'scripts/tool.ts': ["export { BANNED } from '../config/banned.ts';"]
      })
    ).toEqual([
      'parent-import scripts/tool.ts:1',
      'parent-import src/domain/design/codec.ts:1',
      'parent-import tests/e2e/smoke.test.ts:1'
    ]);
  });

  it("7 deep-import: nothing reaches into another component's folder", () => {
    expect(
      violations({
        'src/features/generate/GenerateButton/GenerateButton.tsx': [
          "import Swatch from '@/components/shared/Swatch/Swatch';",
          '',
          'const GenerateButton = () => <Swatch color="#000000" />;',
          '',
          'export default GenerateButton;'
        ]
      })
    ).toEqual(['deep-import src/features/generate/GenerateButton/GenerateButton.tsx:1']);
  });

  it('8 boundary: layers import only what 04 §2 allows', () => {
    expect(
      violations({
        'src/domain/design/codec.ts': [
          "import { create } from 'zustand';",
          "import { useDesignStore } from '@/store/design/useDesignStore';"
        ],
        'src/store/generation/useGenerationStore.ts': [
          "import { generatePack } from '@/render/generate-pack';"
        ],
        'src/render/zip.ts': ["import { downloadZip } from 'client-zip';"],
        'src/platform/storage/storage.ts': ["import { useState } from 'react';"],
        'src/components/shared/Swatch/Swatch.tsx': [
          "import { useDesignStore } from '@/store/design/useDesignStore';",
          "import classes from './Swatch.module.css';",
          '',
          'const Swatch = () => <span className={classes.root} />;',
          '',
          'export default Swatch;'
        ],
        'src/marketing/Hero/Hero.tsx': [
          "import { storage } from '@/platform/storage/storage';",
          "import { track } from '@/platform/analytics/analytics';",
          '',
          'const Hero = () => null;',
          '',
          'export default Hero;'
        ],
        'src/marketing/Hero/index.ts': ["export { default } from './Hero';"]
      })
    ).toEqual([
      'boundary src/components/shared/Swatch/Swatch.tsx:1',
      'boundary src/domain/design/codec.ts:1',
      'boundary src/domain/design/codec.ts:2',
      'boundary src/marketing/Hero/Hero.tsx:1',
      'boundary src/platform/storage/storage.ts:1',
      'boundary src/render/zip.ts:1',
      'boundary src/store/generation/useGenerationStore.ts:1'
    ]);
  });

  it('9 banned-package: no 09 §5 package in src or package.json (moment only as a devDependency)', () => {
    expect(
      violations({
        'src/features/generate/zip.ts': [
          "import JSZip from 'jszip';",
          "import type { Moment } from 'moment';",
          "import '@fontsource/montserrat';"
        ],
        'package.json': ['{ "dependencies": { "moment": "2.26.0", "lodash": "4.17.21" } }']
      })
    ).toEqual([
      'banned-package package.json:1',
      'banned-package package.json:1',
      'banned-package src/features/generate/zip.ts:1',
      'banned-package src/features/generate/zip.ts:2',
      'banned-package src/features/generate/zip.ts:3'
    ]);
  });
});
