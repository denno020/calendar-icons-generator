type Scheduler = { readonly yield?: () => Promise<void> };

/**
 * Lets the browser handle input and paint between batches of long work, such as generation and font detection.
 * Uses `scheduler.yield()` where it exists (the continuation keeps its priority) and a macrotask otherwise.
 */
export const yieldToMain = (): Promise<void> => {
  const scheduler = (globalThis as { readonly scheduler?: Scheduler }).scheduler;
  if (typeof scheduler?.yield === 'function') return scheduler.yield();
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};
