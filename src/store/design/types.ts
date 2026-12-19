// Contract (04 §3.4), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

import type { Design, DesignPart, DesignStyle } from '@/domain/design/types';

export type DesignState = {
  design: Design;
  /** Merges `patch` into one part, then applies `normalizeDesign`. Unchanged parts keep their identity. */
  setPart: <K extends DesignPart>(part: K, patch: Partial<Design[K]>) => void;
  setStyle: (style: DesignStyle) => void;
  /** "Switch to Months" / "Switch to Dates" (02 §11). */
  toggleStyle: () => void;
  /** Replaces the whole design, e.g. from the decoded URL before the first render (04 §4.1). */
  hydrate: (design: Design) => void;
  reset: () => void;
};
