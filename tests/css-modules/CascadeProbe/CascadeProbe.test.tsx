// ADR-014 guarantees, proved by the WS0-10 spike and kept as a regression test:
// - class names are typed (an unknown class is a type error);
// - an unlayered module class passed to a vendored shadcn component beats its layered Tailwind utility;
// - module CSS and vendored components read the same tokens, in light and in dark.
import '@/styles/globals.css';
import { afterEach, expect, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-react';
import CascadeProbe from './CascadeProbe';
import classes from './CascadeProbe.module.css';

const background = (element: Element): string => getComputedStyle(element).backgroundColor;

afterEach(() => {
  document.documentElement.classList.remove('dark');
});

test('class names are typed and scoped with the fixed pattern', () => {
  // @ts-expect-error -- `missing` isn't a class in CascadeProbe.module.css, so this must not type-check.
  const missing: unknown = classes.missing;
  expect(missing).toBeUndefined();
  expect(classes.override).toMatch(/^CascadeProbe-module_override_[\w-]+$/);
});

test('a module class overrides the vendored Button utility', async () => {
  await render(<CascadeProbe label="Generate" />);
  const overridden = page.getByRole('button', { name: 'Generate', exact: true }).element();
  const plain = page.getByRole('button', { name: 'Generate (plain)' }).element();
  expect(background(plain)).toBe('rgb(117, 77, 192)'); // bg-primary, #754dc0
  expect(background(overridden)).toBe('rgb(255, 0, 0)');
});

test('module CSS and vendored components follow the dark tokens together', async () => {
  await render(<CascadeProbe label="Tokens" />);
  const surface = page.getByTestId('surface').element();
  const card = page.getByTestId('card').element();
  expect(background(surface)).toBe('rgb(255, 255, 255)');
  expect(background(card)).toBe('rgb(245, 245, 245)');

  document.documentElement.classList.add('dark');
  expect(background(surface)).toBe('rgb(34, 34, 34)');
  expect(background(card)).toBe('rgb(51, 51, 51)');
});
