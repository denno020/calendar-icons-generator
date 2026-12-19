import type { LoadAdSense, PushSlot } from '@/platform/ads/types';

// STUB(WS2): loads nothing, so no ad requests leave a dev or test session. WS2-13 injects the script and pushes slots.
export const loadAdSense: LoadAdSense = () => {};
export const pushSlot: PushSlot = () => {};
