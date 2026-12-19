// Contract (04 §3.4), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

/** Replaces legacy's blocking `alert` (02 §10): the dialog shows the reason inline. */
export type AddFontResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not-installed' | 'duplicate' | 'empty' };

/** Persisted under the legacy localStorage keys `systemFonts` and `customFonts` (02 §9). */
export type FontsState = {
  systemFonts: readonly string[];
  /** Newest first. */
  customFonts: readonly string[];
  detection: 'idle' | 'running' | 'done';
  addCustomFont: (name: string) => AddFontResult;
  removeCustomFont: (name: string) => void;
  /** Detects the installed candidates in the background (Q15) and records `detect_fonts_duration`. */
  detectSystemFonts: () => Promise<void>;
};
