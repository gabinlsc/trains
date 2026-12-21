import { EMPTY_NETWORK, type Network } from '@trains/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NetworkSnapshot } from './snapshot.svelte.ts';

const A: Network = { ...EMPTY_NETWORK };
const B = { ...EMPTY_NETWORK };
const C = { ...EMPTY_NETWORK };

describe('instantané du réseau', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('suit aussitôt le réseau hors déplacement', () => {
    const snap = new NetworkSnapshot(A, 250);
    snap.sync(B, false);
    expect(snap.network).toBe(B);
    snap.sync(C, false);
    expect(snap.network).toBe(C);
  });

  it('pendant un glisser, ne rafraîchit qu’au plus toutes les 250 ms', () => {
    const snap = new NetworkSnapshot(A, 250);
    snap.sync(B, true);
    expect(snap.network).toBe(B);
    vi.advanceTimersByTime(100);
    snap.sync(C, true);
    expect(snap.network).toBe(B);
    vi.advanceTimersByTime(149);
    expect(snap.network).toBe(B);
    vi.advanceTimersByTime(1);
    expect(snap.network).toBe(C);
  });

  it('à la fin du déplacement, rattrape immédiatement et annule l’attente', () => {
    const snap = new NetworkSnapshot(A, 250);
    snap.sync(B, true);
    snap.sync(C, true);
    expect(snap.network).toBe(B);
    snap.sync(C, false);
    expect(snap.network).toBe(C);
    const D = { ...EMPTY_NETWORK };
    snap.sync(D, false);
    vi.advanceTimersByTime(1000);
    expect(snap.network).toBe(D);
  });
});
