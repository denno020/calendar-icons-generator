import type { NormalizeDesign } from '@/domain/design/types';

// STUB(WS2): returns the design unchanged. WS2-01 implements the Q4 rule (`minimal` only for dates + days).
export const normalizeDesign: NormalizeDesign = (design) => design;
