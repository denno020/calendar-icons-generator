import { createMemoryClipboard } from '@/platform/clipboard/memory-clipboard';
import type { ClipboardPort } from '@/platform/clipboard/types';

// STUB(WS2): writes to memory. WS2-10 uses navigator.clipboard.writeText and rejects with a typed error.
export const clipboard: ClipboardPort = createMemoryClipboard();
