import { describe, expect, it } from 'vitest';
import { OVERLAYS } from '../map/layers/catalog.ts';
import { chipPressed, LAYER_CHIPS } from './layer-chips.ts';

describe('puces de calques', () => {
  it('place chaque calque, sauf les cours d’eau, dans exactement une puce', () => {
    for (const overlay of OVERLAYS) {
      const count = LAYER_CHIPS.filter((chip) => chip.overlays.includes(overlay.id)).length;
      expect(count, overlay.id).toBe(overlay.id === 'rivers' ? 0 : 1);
    }
  });

  it('ne référence que des calques du catalogue', () => {
    const ids = new Set(OVERLAYS.map((o) => o.id));
    for (const chip of LAYER_CHIPS) for (const id of chip.overlays) expect(ids.has(id)).toBe(true);
  });

  it('enfonce une puce seulement si tous ses calques sont visibles', () => {
    const relief = { overlays: ['hillshade', 'contours'] };
    expect(chipPressed(relief, (id) => id === 'hillshade')).toBe(false);
    expect(chipPressed(relief, () => true)).toBe(true);
  });
});
