import { useState } from 'react';

export type YearStepperProps = {
  readonly id: string;
  /** Accessible name, e.g. "Which Year?" (02 §11). */
  readonly label: string;
  /** Always a valid year: an integer from `min` to `max`. */
  readonly value: number;
  /** Default 1000 (Q13). */
  readonly min?: number | undefined;
  /** Default 9999 (Q13). */
  readonly max?: number | undefined;
  /** Fires only with valid years. While the text is incomplete or out of range, the field shows it and fires nothing. */
  readonly onChange: (year: number) => void;
};

// STUB(WS3): native buttons and a text input. WS3-03 styles it and adds the validation feedback.
const YearStepper = ({ id, label, value, min = 1000, max = 9999, onChange }: YearStepperProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const step = (delta: number) => {
    setDraft(null);
    onChange(Math.min(max, Math.max(min, value + delta)));
  };
  return (
    <div role="group" aria-label={label}>
      <button type="button" aria-label="Previous year" onClick={() => step(-1)}>
        −
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(event) => {
          const text = event.currentTarget.value;
          const year = Number(text);
          const valid = /^\d{4}$/.test(text) && year >= min && year <= max;
          setDraft(valid ? null : text);
          if (valid) onChange(year);
        }}
        onBlur={() => {
          setDraft(null);
        }}
      />
      <button type="button" aria-label="Next year" onClick={() => step(1)}>
        +
      </button>
    </div>
  );
};

export default YearStepper;
