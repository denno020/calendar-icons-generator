import { createMemoryStorage } from '@/platform/storage/memory-storage';
import type { KeyValueStorage } from '@/platform/storage/types';

// STUB(WS2): in memory, so nothing persists. WS2-04 wraps localStorage, falling back to memory when it throws.
export const storage: KeyValueStorage = createMemoryStorage();
