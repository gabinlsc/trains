import { describe, expect, it } from 'vitest';
import type { Table } from './data.ts';
import { bubbleLayers, demandBubbles, UNKNOWN_SHARE } from './demand-bubbles.ts';

const table: Table = {
  fields: ['nom', 'population', 'lng', 'lat'],
  rows: [
    ['A', 1000, 2.1, 48.1],
    ['B', 250000, 'x', 45],
    ['C', 40, 5.5, 43.2],
    ['D', 9000, 1.0, 44.0],
  ],
};

describe('bulles de demande', () => {
  it('garde l’ordre, recopie la population et prend la part du train de la même ligne', () => {
    const fc = demandBubbles(table, [0.1, 0.9, 0.25, 0.7]);
    // La ligne B (coordonnée illisible) est ignorée, mais les parts restent alignées sur les lignes.
    expect(fc.features.map((f) => f.properties)).toEqual([
      { population: 1000, share: 0.1 },
      { population: 40, share: 0.25 },
      { population: 9000, share: 0.7 },
    ]);
    expect(fc.features[1]?.geometry.coordinates).toEqual([5.5, 43.2]);
  });

  it('met la part à 0 sans résultat de demande', () => {
    const fc = demandBubbles(table, null);
    expect(fc.features).toHaveLength(3);
    expect(fc.features.every((f) => f.properties.share === 0)).toBe(true);
  });

  it('marque toutes les bulles comme inconnues quand la demande est indisponible', () => {
    const fc = demandBubbles(table, 'unavailable');
    expect(fc.features).toHaveLength(3);
    expect(fc.features.every((f) => f.properties.share === UNKNOWN_SHARE)).toBe(true);
    expect(UNKNOWN_SHARE).toBeLessThan(0);
    expect(JSON.stringify(bubbleLayers('light')[0]?.paint)).toContain('#8A8F98');
  });

  it('lève une erreur sans colonnes lng/lat/population', () => {
    expect(() => demandBubbles({ fields: ['nom'], rows: [] }, null)).toThrow();
  });

  it('dessine une seule couche de cercles sous le nom demand-bubbles', () => {
    const [layer, ...rest] = bubbleLayers('light');
    expect(rest).toEqual([]);
    expect(layer?.id).toBe('demand-bubbles');
    expect(layer?.type).toBe('circle');
    expect(JSON.stringify(layer?.paint)).toContain('#13897F');
    expect(JSON.stringify(layer?.paint)).toContain('#E4703A');
  });
});
