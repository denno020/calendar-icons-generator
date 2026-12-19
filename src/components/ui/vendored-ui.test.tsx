// Smoke test for the vendored shadcn components (WS0-06): they compile, render in Chromium, and pick up the tokens
// from theme.css through Tailwind. WS3 owns this folder and may replace this file with per-component tests.
import '@/styles/globals.css';
import { expect, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

test('the inline vendored components render', async () => {
  const screen = await render(
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>Card</CardTitle>
        </CardHeader>
        <CardContent>
          <Button>Primary</Button>
          <Label htmlFor="name">Name</Label>
          <Input id="name" />
          <Checkbox aria-label="Include blanks" />
          <Switch aria-label="Header" />
          <Slider aria-label="Size" defaultValue={[50]} />
          <Separator />
          <Progress value={40} />
          <Skeleton />
          <ToggleGroup type="single" aria-label="Style">
            <ToggleGroupItem value="dates">Dates</ToggleGroupItem>
            <ToggleGroupItem value="months">Months</ToggleGroupItem>
          </ToggleGroup>
          <RadioGroup aria-label="Format" defaultValue="full">
            <RadioGroupItem value="full" aria-label="Full" />
          </RadioGroup>
          <ScrollArea>Scrollable</ScrollArea>
          <Tooltip>
            <TooltipTrigger>Hover me</TooltipTrigger>
            <TooltipContent>Tip</TooltipContent>
          </Tooltip>
          <Command>
            <CommandInput placeholder="Search fonts" />
            <CommandList>
              <CommandEmpty>No fonts</CommandEmpty>
              <CommandGroup>
                <CommandItem>Montserrat</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CardContent>
      </Card>
      <Toaster />
    </TooltipProvider>
  );

  const button = screen.getByRole('button', { name: 'Primary' });
  await expect.element(button).toBeVisible();
  // bg-primary resolves to --primary from theme.css (#754dc0), and the UI font is Montserrat.
  expect(getComputedStyle(button.element()).backgroundColor).toBe('rgb(117, 77, 192)');
  expect(getComputedStyle(document.documentElement).fontFamily).toContain('Montserrat');
  await expect.element(screen.getByRole('switch', { name: 'Header' })).toBeVisible();
  // Radix puts role="slider" on the thumb, which the Root's aria-label doesn't name.
  await expect.element(screen.getByRole('slider')).toBeVisible();
  await expect.element(screen.getByRole('option', { name: 'Montserrat' })).toBeVisible();
});

// These portal into document.body, outside the render container, so they're queried on the whole page. Each opens
// on its own: an open modal hides everything else from the accessibility tree.
test('the vendored Dialog renders', async () => {
  const screen = await render(
    <Dialog open>
      <DialogContent>
        <DialogTitle>Dialog</DialogTitle>
        <DialogDescription>Dialog body</DialogDescription>
      </DialogContent>
    </Dialog>
  );
  await expect.element(page.getByRole('dialog', { name: 'Dialog' })).toBeVisible();
  await screen.unmount();
});

test('the vendored Sheet renders', async () => {
  const screen = await render(
    <Sheet open>
      <SheetContent>
        <SheetTitle>Sheet</SheetTitle>
        <SheetDescription>Sheet body</SheetDescription>
      </SheetContent>
    </Sheet>
  );
  await expect.element(page.getByRole('dialog', { name: 'Sheet' })).toBeVisible();
  await screen.unmount();
});

test('the vendored Popover renders', async () => {
  const screen = await render(
    <Popover open>
      <PopoverTrigger>Colour</PopoverTrigger>
      <PopoverContent>Picker</PopoverContent>
    </Popover>
  );
  await expect.element(page.getByText('Picker')).toBeVisible();
  await screen.unmount();
});
