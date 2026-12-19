import type { ApplyTheme } from '@/platform/theme/types';

// STUB(WS2): sets the class once and doesn't follow later OS changes. WS2-12 adds the matchMedia listener.
export const applyTheme: ApplyTheme = (preference) => {
  const dark =
    preference === 'dark' ||
    (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  return () => {};
};
