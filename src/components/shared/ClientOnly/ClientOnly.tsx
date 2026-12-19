import { useSyncExternalStore, type ReactNode } from 'react';

export type ClientOnlyProps = {
  /** Rendered only in the browser, after hydration. May read the time, `window` or randomness. */
  readonly children: ReactNode;
  /** Prerendered and shown until then. Give it the same size as `children` so nothing shifts (no CLS). Default nothing. */
  readonly fallback?: ReactNode | undefined;
};

const subscribe = () => () => {};

// STUB(WS3): works (the server snapshot is the fallback, so hydration matches), but untested. WS3-03 owns the tests.
const ClientOnly = ({ children, fallback = null }: ClientOnlyProps) => {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  return isClient ? children : fallback;
};

export default ClientOnly;
