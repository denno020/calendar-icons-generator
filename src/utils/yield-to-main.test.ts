import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { yieldToMain } from '@/utils/yield-to-main';

describe('yieldToMain', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves after queued macrotasks when there is no scheduler', async () => {
    const order: string[] = [];
    setTimeout(() => order.push('macrotask'), 0);
    await yieldToMain();
    order.push('after yield');
    expect(order).toEqual(['macrotask', 'after yield']);
  });

  it('uses scheduler.yield when the platform has it', async () => {
    const schedulerYield = vi.fn(() => Promise.resolve());
    vi.stubGlobal('scheduler', { yield: schedulerYield });
    await yieldToMain();
    expect(schedulerYield).toHaveBeenCalledOnce();
  });
});
