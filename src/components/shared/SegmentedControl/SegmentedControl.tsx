import { useId } from 'react';

export type SegmentedOption<T extends string> = {
  readonly value: T;
  /** Visible text, e.g. "01", "Days" or today's weekday name. */
  readonly label: string;
  readonly disabled?: boolean | undefined;
};

export type SegmentedControlProps<T extends string> = {
  /** Accessible name of the group, e.g. "Date Format". */
  readonly label: string;
  readonly value: T;
  /** In display order. Leave an option out rather than disabling it when it doesn't apply (e.g. `minimal` in months style). */
  readonly options: readonly SegmentedOption<T>[];
  /** Exactly one option is always selected: there's no deselect. */
  readonly onChange: (value: T) => void;
};

// STUB(WS3): native radio buttons. WS3-03 builds it on the shadcn ToggleGroup (single, required).
const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange
}: SegmentedControlProps<T>) => {
  const name = useId();
  return (
    <fieldset>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={option.disabled}
            onChange={() => {
              onChange(option.value);
            }}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
};

export default SegmentedControl;
