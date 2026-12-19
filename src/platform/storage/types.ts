// Contract (04 §3.5), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

/** A string key-value store: `localStorage` in the browser, memory in tests and when storage throws. */
export type KeyValueStorage = {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
};
