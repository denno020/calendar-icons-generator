import { useId, type ReactNode } from 'react';

export type SettingsSectionToggle = {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
};

export type SettingsSectionProps = {
  /** The panel title, e.g. "Header Label", or "Month No." for Date in months style (02 §11). */
  readonly title: string;
  /** The panel's on/off switch, named by the title. Header, Header Label and Outline have one; Background and Date don't. */
  readonly toggle?: SettingsSectionToggle | undefined;
  /** The panel's controls, colour first. Not rendered while the toggle is off: a switched-off panel hides them all (02 §11). */
  readonly children: ReactNode;
};

// STUB(WS3): native elements with final Props. WS3-03 builds it on shadcn Switch with its own CSS module.
const SettingsSection = ({ title, toggle, children }: SettingsSectionProps) => {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {toggle && (
        <input
          type="checkbox"
          role="switch"
          aria-labelledby={headingId}
          checked={toggle.checked}
          onChange={(event) => {
            toggle.onCheckedChange(event.currentTarget.checked);
          }}
        />
      )}
      {(!toggle || toggle.checked) && <div>{children}</div>}
    </section>
  );
};

export default SettingsSection;
