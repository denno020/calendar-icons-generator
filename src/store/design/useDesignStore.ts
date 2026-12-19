import { create } from 'zustand';
import { normalizeDesign } from '@/domain/design/constraints';
import { DEFAULT_DESIGN } from '@/domain/design/defaults';
import type { Design } from '@/domain/design/types';
import type { DesignState } from '@/store/design/types';

// STUB(WS2): working actions over the default design. WS2-06 adds the tests and the initial-state helpers.
export const useDesignStore = create<DesignState>()((set) => ({
  design: DEFAULT_DESIGN,
  setPart: (part, patch) => {
    set(({ design }) => {
      const next: Design = { ...design, [part]: { ...design[part], ...patch } };
      return { design: normalizeDesign(next) };
    });
  },
  setStyle: (style) => {
    set(({ design }) => ({ design: normalizeDesign({ ...design, style }) }));
  },
  toggleStyle: () => {
    set(({ design }) => ({
      design: normalizeDesign({ ...design, style: design.style === 'dates' ? 'months' : 'dates' })
    }));
  },
  hydrate: (design) => {
    set({ design: normalizeDesign(design) });
  },
  reset: () => {
    set({ design: DEFAULT_DESIGN });
  }
}));
