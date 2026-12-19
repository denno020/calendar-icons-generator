import type { ReactNode } from 'react';

export type ValueSliderProps = {
  readonly id: string;
  /** Accessible name, e.g. "Header Label Font Size". Also the visible label when there's no `icon`. */
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  /** Default 1. */
  readonly step?: number | undefined;
  /**
   * Puts `max` at the start of the track, so moving right lowers the value. Border radius uses it: a smaller divisor
   * means rounder corners (02 §1).
   */
  readonly inverted?: boolean | undefined;
  /** Shown in place of the visible label, as legacy's icons were (the label stays the accessible name). */
  readonly icon?: ReactNode | undefined;
  /** Text for the value tooltip and `aria-valuetext`. Default `String(value)`. */
  readonly formatValue?: ((value: number) => string) | undefined;
  /** Fires while dragging, at most once per animation frame. */
  readonly onChange: (value: number) => void;
  /** Fires once when a drag or key press ends. */
  readonly onCommit?: ((value: number) => void) | undefined;
};

// STUB(WS3): a native range input, not throttled. WS3-03 builds it on the shadcn Slider (rAF-throttled, value tooltip).
const ValueSlider = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  inverted = false,
  icon,
  formatValue = String,
  onChange,
  onCommit
}: ValueSliderProps) => {
  // An inverted slider shows `min + max - value`, so the same arithmetic maps both ways. Rounding drops the float
  // noise (23.6 - 15 = 8.600000000000001), which the browser would otherwise snap and report back as a change.
  const toPosition = (n: number) => (inverted ? Number((min + max - n).toFixed(10)) : n);
  return (
    <label htmlFor={id}>
      {icon ?? label}
      <input
        type="range"
        id={id}
        aria-label={label}
        aria-valuetext={formatValue(value)}
        min={min}
        max={max}
        step={step}
        value={toPosition(value)}
        onChange={(event) => {
          onChange(toPosition(event.currentTarget.valueAsNumber));
        }}
        onPointerUp={(event) => {
          onCommit?.(toPosition(event.currentTarget.valueAsNumber));
        }}
        onKeyUp={(event) => {
          onCommit?.(toPosition(event.currentTarget.valueAsNumber));
        }}
      />
    </label>
  );
};

export default ValueSlider;
