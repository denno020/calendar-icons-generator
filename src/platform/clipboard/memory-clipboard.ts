import type { ClipboardPort } from '@/platform/clipboard/types';

export type MemoryClipboard = ClipboardPort & {
  /** Every text written, oldest first. */
  readonly texts: readonly string[];
};

/** An in-memory clipboard for tests. With `fail: true` every write rejects, as a denied permission does. */
export const createMemoryClipboard = ({
  fail = false
}: { readonly fail?: boolean } = {}): MemoryClipboard => {
  const texts: string[] = [];
  return {
    texts,
    writeText: (text) => {
      if (fail)
        return Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError'));
      texts.push(text);
      return Promise.resolve();
    }
  };
};
