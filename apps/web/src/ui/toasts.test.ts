import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastQueue } from './toasts.svelte.ts';

describe('ToastQueue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('ajoute puis retire un toast après son délai', () => {
    const q = new ToastQueue();
    q.push('a');
    expect(q.items.map((i) => i.text)).toEqual(['a']);
    vi.advanceTimersByTime(4999);
    expect(q.items).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(q.items).toHaveLength(0);
  });

  it('respecte un délai personnalisé et le type', () => {
    const q = new ToastQueue();
    q.push('e', 'error', 100);
    expect(q.items[0]?.kind).toBe('error');
    vi.advanceTimersByTime(100);
    expect(q.items).toHaveLength(0);
  });

  it('dismiss retire immédiatement', () => {
    const q = new ToastQueue();
    const id = q.push('a');
    q.push('b');
    q.dismiss(id);
    expect(q.items.map((i) => i.text)).toEqual(['b']);
  });

  it('garde au plus 3 toasts : le plus ancien sort', () => {
    const q = new ToastQueue();
    for (const x of ['1', '2', '3', '4']) q.push(x);
    expect(q.items.map((i) => i.text)).toEqual(['2', '3', '4']);
  });
});
