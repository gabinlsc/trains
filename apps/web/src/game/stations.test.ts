import type { DemandResult } from '@trains/engine';
import { addLine, addNode, addSegment, EMPTY_NETWORK, type Network } from '@trains/shared';
import { describe, expect, it } from 'vitest';
import { stationRows } from './stations.ts';

const station = { type: 'gare' as const, platforms: 2, terminus: false };
const LINE = {
  name: 'Transversale',
  color: '#0072ce',
  stock: 'regional-electrique',
  headwayMin: 60,
  firstDepartureMin: 360,
  lastDepartureMin: 1320,
};

function base(): Network {
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', name: 'Zola', station }).network;
  n = addNode(n, [2.4, 47], { id: 'n_bbbbbb', name: 'Albi', station }).network;
  n = addNode(n, [2.8, 47], { id: 'n_cccccc', name: 'Meaux', station }).network;
  n = addNode(n, [3.2, 47], { id: 'n_jjjjjj' }).network;
  n = addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa' }).network;
  n = addSegment(n, 'n_bbbbbb', 'n_cccccc', { id: 's_bbbbbb' }).network;
  return n;
}

function withLine(n: Network, code: string, stops: string[]): Network {
  return addLine(n, { ...LINE, code, stops }, { id: `l_${code}` }).network;
}

const demand = (boardings: Record<string, number>): DemandResult =>
  ({
    boardings,
    catchments: {
      n_aaaaaa: { population: 1000, accessMin: 12, communes: 3 },
      n_bbbbbb: { population: 5000, accessMin: 9, communes: 7 },
      n_cccccc: { population: 300, accessMin: 20, communes: 1 },
    },
  }) as unknown as DemandResult;

describe('stationRows', () => {
  it('trie par montées décroissantes puis par nom', () => {
    const rows = stationRows(
      base(),
      demand({ n_aaaaaa: 50, n_bbbbbb: 80, n_cccccc: 50 }),
      'boardings',
    );
    expect(rows.map((r) => r.name)).toEqual(['Albi', 'Meaux', 'Zola']);
    expect(rows[0]).toMatchObject({ boardings: 80, population: 5000, accessMin: 9, communes: 7 });
  });

  it('trie par nombre de lignes décroissant puis par nom', () => {
    let n = base();
    n = withLine(n, 'A', ['n_aaaaaa', 'n_bbbbbb']);
    n = withLine(n, 'B', ['n_bbbbbb', 'n_cccccc']);
    const rows = stationRows(n, null, 'lines');
    expect(rows.map((r) => r.name)).toEqual(['Albi', 'Meaux', 'Zola']);
    expect(rows[0]?.lineCodes).toEqual(['A', 'B']);
  });

  it('une gare sans ligne a une liste de lignes vide', () => {
    const rows = stationRows(base(), null, 'name');
    expect(rows.map((r) => r.name)).toEqual(['Albi', 'Meaux', 'Zola']);
    expect(rows.every((r) => r.lineCodes.length === 0)).toBe(true);
  });

  it('sans demande, les valeurs sont nulles et le tri par montées retombe sur le nom', () => {
    const rows = stationRows(base(), null, 'boardings');
    expect(rows.map((r) => r.name)).toEqual(['Albi', 'Meaux', 'Zola']);
    expect(rows[0]).toMatchObject({
      boardings: null,
      population: null,
      accessMin: null,
      communes: null,
    });
  });

  it('exclut les bifurcations et points de passage', () => {
    const rows = stationRows(base(), null, 'name');
    expect(rows.map((r) => r.id)).not.toContain('n_jjjjjj');
    expect(rows).toHaveLength(3);
  });
});
