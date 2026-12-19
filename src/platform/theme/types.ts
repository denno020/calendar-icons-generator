// Contract (04 §3.4–§3.5), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// ThemePreference lives here rather than in store/preferences/types.ts because platform/ must not import store/ (04 §2).

export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * Puts `.dark` on `<html>` (or takes it off) to match `preference`. For `system` it follows `prefers-color-scheme`
 * and keeps following it. Returns a function that removes that listener.
 */
export type ApplyTheme = (preference: ThemePreference) => () => void;
