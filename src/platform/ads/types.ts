// Contract (WS2-13, ADR-010), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

/** Adds the AdSense script for `client` (`ca-pub-…`) once, however often it's called. */
export type LoadAdSense = (client: string) => void;

/** Asks AdSense to fill one `<ins class="adsbygoogle">` slot. Called once per mount (the `AdSlot` `onMount` callback). */
export type PushSlot = (slot: HTMLElement) => void;
