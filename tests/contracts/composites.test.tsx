// WS0-13: the shared composites exist with their final Props and are imported through their folders, so WS4 and WS5
// can build against them before WS3 implements them. Behaviour that WS3 owns (styling, Popover, Command) isn't tested here.

import { expect, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-react';
import AdSlot from '@/components/shared/AdSlot';
import BrandIcon from '@/components/shared/BrandIcon';
import ClientOnly from '@/components/shared/ClientOnly';
import ColorField from '@/components/shared/ColorField';
import FontCombobox from '@/components/shared/FontCombobox';
import SegmentedControl from '@/components/shared/SegmentedControl';
import SettingsSection from '@/components/shared/SettingsSection';
import ValueSlider from '@/components/shared/ValueSlider';
import YearStepper from '@/components/shared/YearStepper';
import type { DateFormat } from '@/domain/design/types';

test('SettingsSection hides its controls while the toggle is off', async () => {
  const onCheckedChange = vi.fn();
  const screen = await render(
    <SettingsSection title="Outline" toggle={{ checked: false, onCheckedChange }}>
      <span>Thickness</span>
    </SettingsSection>
  );
  await expect.element(screen.getByText('Thickness')).not.toBeInTheDocument();
  await screen.getByRole('switch', { name: 'Outline' }).click();
  expect(onCheckedChange).toHaveBeenCalledWith(true);
});

test('SegmentedControl reports the chosen option', async () => {
  const onChange = vi.fn<(value: DateFormat) => void>();
  const screen = await render(
    <SegmentedControl<DateFormat>
      label="Date Format"
      value="full"
      options={[
        { value: 'full', label: '01' },
        { value: 'minimal', label: '1' },
        { value: 'ordinal', label: '1st' }
      ]}
      onChange={onChange}
    />
  );
  await screen.getByRole('radio', { name: '1st' }).click();
  expect(onChange).toHaveBeenCalledWith('ordinal');
});

test('ValueSlider maps an inverted track back to the value', async () => {
  const onChange = vi.fn();
  const screen = await render(
    <ValueSlider
      id="radius"
      label="Border Radius"
      value={15}
      min={3.6}
      max={20}
      step={0.1}
      inverted
      onChange={onChange}
    />
  );
  const slider = screen.getByRole('slider', { name: 'Border Radius' });
  await expect.element(slider).toHaveValue('8.6');
  await userEvent.keyboard('{Tab}{ArrowRight}');
  expect(onChange).toHaveBeenCalledOnce();
  expect(onChange.mock.lastCall?.[0]).toBeCloseTo(14.9);
});

test('YearStepper steps and only reports valid years', async () => {
  const onChange = vi.fn();
  const screen = await render(
    <YearStepper id="year" label="Which Year?" value={2026} onChange={onChange} />
  );
  await screen.getByRole('button', { name: 'Next year' }).click();
  expect(onChange).toHaveBeenLastCalledWith(2027);
  await screen.getByRole('textbox', { name: 'Which Year?' }).fill('20');
  expect(onChange).toHaveBeenCalledTimes(1);
});

test('the other composites render with their final Props', async () => {
  const onMount = vi.fn();
  const screen = await render(
    <>
      <ColorField
        id="header-colour"
        label="Header Colour"
        value="#FFFFFF80"
        onPreview={() => {}}
        onCommit={() => {}}
      />
      <FontCombobox
        id="date-font"
        label="Date Font"
        value="serif"
        pinnedFonts={['sans-serif', 'serif', 'monospace']}
        fonts={['Georgia']}
        onChange={() => {}}
      />
      <BrandIcon name="reddit" title="Reddit" />
      <ClientOnly fallback={<span>server</span>}>
        <span>client</span>
      </ClientOnly>
      <AdSlot client="ca-pub-0" slot="1" width={380} height={120} onMount={onMount} />
    </>
  );
  await expect.element(screen.getByLabelText('Header Colour')).toHaveValue('#ffffff');
  await expect.element(screen.getByRole('combobox', { name: 'Date Font' })).toHaveValue('serif');
  await expect.element(screen.getByRole('img', { name: 'Reddit' })).toBeInTheDocument();
  await expect.element(page.getByText('client')).toBeInTheDocument();
  expect(onMount).toHaveBeenCalledOnce();
});
