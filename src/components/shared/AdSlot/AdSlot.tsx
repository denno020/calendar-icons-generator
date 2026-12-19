import { useEffect, useRef } from 'react';

export type AdSlotProps = {
  /** The AdSense publisher, `ca-pub-…` (`ADSENSE_CLIENT` in `@/config/app-config`). */
  readonly client: string;
  /** The slot ID (`ADSENSE_SLOTS` in `@/config/app-config`). */
  readonly slot: string;
  /** Reserved size in px, so the page doesn't shift when the ad loads: 728×90 or 380×120 (02 §13). */
  readonly width: number;
  readonly height: number;
  /** Called once after mount with the `<ins class="adsbygoogle">` element, to push it (`pushSlot` from `@/platform/ads/ads`). */
  readonly onMount: (slot: HTMLElement) => void;
};

/** The class AdSense looks for. A third-party hook, not styling, so it's exempt from ADR-014. */
const ADSENSE_SLOT_CLASS = 'adsbygoogle';

// STUB(WS3): an unstyled reserved box. WS3-03 styles the reservation with its CSS module.
const AdSlot = ({ client, slot, width, height, onMount }: AdSlotProps) => {
  const insRef = useRef<HTMLModElement>(null);
  const onMountRef = useRef(onMount);

  useEffect(() => {
    if (insRef.current) onMountRef.current(insRef.current);
  }, []);

  return (
    <ins
      ref={insRef}
      className={ADSENSE_SLOT_CLASS}
      style={{ display: 'inline-block', width, height }}
      data-ad-client={client}
      data-ad-slot={slot}
    />
  );
};

export default AdSlot;
