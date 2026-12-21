import { describe, expect, it } from 'vitest';
import { barLayout } from './charts.ts';

describe('barLayout', () => {
  it('répartit les barres et proportionne les hauteurs', () => {
    const bars = barLayout([0, 50, 100], 300, 100, 10);
    const w = (300 - 2 * 10) / 3;
    expect(bars.map((b) => b.w)).toEqual([w, w, w]);
    expect(bars.map((b) => b.h)).toEqual([0, 50, 100]);
    expect(bars.map((b) => b.y)).toEqual([100, 50, 0]);
    expect(bars[1]?.x).toBeCloseTo(w + 10);
  });

  it('donne des hauteurs nulles quand tout est nul', () => {
    const bars = barLayout([0, 0], 100, 40, 4);
    expect(bars.map((b) => b.h)).toEqual([0, 0]);
    expect(bars.every((b) => Number.isFinite(b.y))).toBe(true);
  });

  it('traite les valeurs négatives comme 0', () => {
    expect(barLayout([-5, 10], 100, 100, 0).map((b) => b.h)).toEqual([0, 100]);
  });

  it('renvoie une liste vide sans valeurs', () => {
    expect(barLayout([], 100, 100, 5)).toEqual([]);
  });
});
