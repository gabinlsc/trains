import type { DemandResult } from '@trains/engine';
import { analyseLine } from '../editor/service.ts';
import {
  addLine,
  addNode,
  addSegment,
  EMPTY_NETWORK,
  type Line,
  type Network,
} from '@trains/shared';
import { describe, expect, it } from 'vitest';
import { lineRows } from './lines.ts';

const station = { type: 'gare' as const, platforms: 2, terminus: false };
const LINE = {
  name: 'Transversale',
  code: 'X',
  color: '#0072ce',
  stock: 'regional-electrique',
  headwayMin: 60,
  firstDepartureMin: 360,
  lastDepartureMin: 1320,
};

function base(): Network {
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', station }).network;
  n = addNode(n, [2.4, 47], { id: 'n_bbbbbb', station }).network;
  n = addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa' }).network;
  return n;
}

function network(): Network {
  return addLine(base(), { ...LINE, stops: ['n_aaaaaa', 'n_bbbbbb'] }, { id: 'l_aaaaaa' }).network;
}

const DEMAND = {
  railTripsPerDay: 2000,
  marketTripsPerDay: 5000,
  lines: {
    l_aaaaaa: { tripsPerDay: 2000, passengerKmPerDay: 60_000, revenueM: 1.75, peakLoadFactor: 0.2 },
  },
  boardings: {},
  catchments: {},
  topPairs: [],
  zoneShares: [],
  matrix: { stations: [], minutes: [] },
} satisfies DemandResult;

describe('lignes du réseau', () => {
  it('résume une ligne circulable avec la demande', () => {
    const [row] = lineRows(network(), DEMAND);
    expect(row).toMatchObject({
      id: 'l_aaaaaa',
      code: 'X',
      color: '#0072ce',
      name: 'Transversale',
      headwayLabel: 'toutes les 60 min',
      tripsPerDay: 2000,
      runnable: true,
    });
    // Recettes 1,75 M€ moins l'exploitation annuelle de la ligne.
    const operating = analyseLine(network(), network().lines.l_aaaaaa as Line).operatingCostM;
    expect(operating).toBeGreaterThan(0);
    expect(row?.resultM).toBeCloseTo(1.75 - (operating ?? 0), 6);
  });

  it('laisse fréquentation et résultat vides sans demande', () => {
    const [row] = lineRows(network(), null);
    expect(row?.tripsPerDay).toBeNull();
    expect(row?.resultM).toBeNull();
    expect(row?.runnable).toBe(true);
  });

  it('signale une ligne dont un arrêt n’est pas relié, triée par code', () => {
    let n = addNode(base(), [3, 47], { id: 'n_cccccc', station }).network;
    n = addLine(
      n,
      { ...LINE, code: 'B', stops: ['n_aaaaaa', 'n_cccccc'] },
      { id: 'l_bbbbbb' },
    ).network;
    n = addLine(
      n,
      { ...LINE, code: 'A', stops: ['n_aaaaaa', 'n_bbbbbb'] },
      { id: 'l_cccccc' },
    ).network;
    const rows = lineRows(n, null);
    expect(rows.map((r) => r.code)).toEqual(['A', 'B']);
    expect(rows[1]?.runnable).toBe(false);
  });
});
