// Contract (04 §3.5), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

/** `navigator.clipboard` only, with no `execCommand` fallback (09 §2). A rejection means the UI shows the text for a manual copy. */
export type ClipboardPort = { writeText(text: string): Promise<void> };
