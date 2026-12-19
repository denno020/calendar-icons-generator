export type FontComboboxProps = {
  readonly id: string;
  /** Accessible name, e.g. "Date Font". */
  readonly label: string;
  /** The selected font family name. */
  readonly value: string;
  /** Listed first, in their own group: the generic families `sans-serif`, `serif`, `monospace` (02 §10). */
  readonly pinnedFonts: readonly string[];
  /** The available fonts (custom first, then detected), after a separator that can't be selected (Q10). */
  readonly fonts: readonly string[];
  readonly onChange: (font: string) => void;
};

// STUB(WS3): a native select. WS3-03 builds a searchable shadcn Command list with each font previewed in its own face.
const FontCombobox = ({ id, label, value, pinnedFonts, fonts, onChange }: FontComboboxProps) => {
  return (
    <select
      id={id}
      aria-label={label}
      value={value}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
    >
      <optgroup label="Generic">
        {pinnedFonts.map((font) => (
          <option key={font} value={font}>
            {font}
          </option>
        ))}
      </optgroup>
      <optgroup label="Installed">
        {fonts.map((font) => (
          <option key={font} value={font}>
            {font}
          </option>
        ))}
      </optgroup>
    </select>
  );
};

export default FontCombobox;
