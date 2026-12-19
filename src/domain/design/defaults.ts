import type { Design } from '@/domain/design/types';

/**
 * The default design (02 §1). Real, not a stub: every stream renders and tests against it.
 * The legacy URL also carries the derived factors (header 4, label 5.5, date 2), but the percentages win on load,
 * so the effective label factor is 100 / 18 = 5.56 (02 §2).
 */
export const DEFAULT_DESIGN: Design = {
  style: 'dates',
  background: { color: '#FFFFFF', radiusDivisor: 15 },
  header: { enabled: true, color: '#000000', heightPercent: 25 },
  headerLabel: {
    enabled: true,
    color: '#FFFFFF',
    type: 'days',
    format: 'full',
    font: 'sans-serif',
    sizePercent: 18
  },
  date: { color: '#000000', format: 'full', font: 'sans-serif', sizePercent: 50 },
  outline: { enabled: true, color: '#000000', widthPercent: 0.5 }
};
