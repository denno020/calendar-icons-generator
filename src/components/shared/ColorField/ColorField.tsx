import { useEffect, useRef } from 'react';
import type { HexColor } from '@/domain/design/types';

export type ColorFieldProps = {
  readonly id: string;
  /** Accessible name of the swatch, e.g. "Header Colour". */
  readonly label: string;
  /** `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`. */
  readonly value: HexColor;
  /**
   * Fires continuously while dragging (live preview). On cancel (Esc, or closing without a change) it fires once more
   * with the colour the field opened with, which reverts the preview (02 §11).
   */
  readonly onPreview: (color: HexColor) => void;
  /** Fires once when the popover closes with a committed colour. */
  readonly onCommit: (color: HexColor) => void;
};

/** `<input type="color">` only takes `#rrggbb`: drop any alpha and expand the short forms. */
const toInputColor = (value: HexColor): string => {
  const digits = value.slice(1);
  if (digits.length === 3 || digits.length === 4) {
    return `#${digits.slice(0, 3).replaceAll(/./g, '$&$&')}`.toLowerCase();
  }
  return `#${digits.slice(0, 6)}`.toLowerCase();
};

// STUB(WS3): a native colour input (no alpha). WS3-03 builds it from react-colorful in a shadcn Popover (04 §5).
const ColorField = ({ id, label, value, onPreview, onCommit }: ColorFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // React's onChange fires on every input event; the native `change` event fires once, when the picker closes.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const commit = () => {
      onCommit(input.value as HexColor);
    };
    input.addEventListener('change', commit);
    return () => {
      input.removeEventListener('change', commit);
    };
  }, [onCommit]);

  return (
    <input
      ref={inputRef}
      type="color"
      id={id}
      aria-label={label}
      value={toInputColor(value)}
      onChange={(event) => {
        onPreview(event.currentTarget.value as HexColor);
      }}
    />
  );
};

export default ColorField;
