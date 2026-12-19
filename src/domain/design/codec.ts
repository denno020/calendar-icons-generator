import { DEFAULT_DESIGN } from '@/domain/design/defaults';
import type { DecodeDesign, EncodeDesign } from '@/domain/design/types';

// STUB(WS2): ignores the URL and returns the default design. WS2-03 implements decodeLegacy and decodeV2 (ADR-006).
export const decodeDesign: DecodeDesign = (params) => ({
  design: DEFAULT_DESIGN,
  warnings: [],
  schemaVersion: params.get('v') === '2' ? 2 : 1
});

// STUB(WS2): writes only `v=2`. WS2-03 writes every legacy key in legacy order (02 §8).
export const encodeDesign: EncodeDesign = () => new URLSearchParams({ v: '2' });
