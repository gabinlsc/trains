import { networkCost } from '@trains/engine';
import { addLine, addNode, addSegment, EMPTY_NETWORK, type Network } from '@trains/shared';
import { describe, expect, it } from 'vitest';
import { networkCapex, type NetworkKpis } from '../demand/kpis.ts';
import { capexBreakdown, financeRows } from './finance.ts';

function network(): Network {
  const station = { type: 'gare' as const, platforms: 2, terminus: false };
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', station }).network;
  n = addNode(n, [2.4, 47], { id: 'n_bbbbbb', station }).network;
  n = addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa' }).network;
  return addLine(
    n,
    {
      name: 'x',
      code: 'X',
      color: '#0072ce',
      stock: 'regional-electrique',
      stops: ['n_aaaaaa', 'n_bbbbbb'],
      headwayMin: 60,
      firstDepartureMin: 360,
      lastDepartureMin: 1320,
    },
    { id: 'l_aaaaaa' },
  ).network;
}

const kpis = (over: Partial<NetworkKpis>): NetworkKpis => ({
  trackKm: 0,
  stations: 0,
  lines: 0,
  capexM: 0,
  maintenanceM: 3,
  fleet: 0,
  fleetCostM: 0,
  operatingM: 10,
  tripsPerDay: null,
  passengerKmPerYear: null,
  revenueM: null,
  balanceM: null,
  co2AvoidedT: null,
  ...over,
});

describe('financeRows', () => {
  it('sans demande : recettes et solde inconnus, charges chiffrées', () => {
    const rows = financeRows(kpis({}));
    expect(rows.map((r) => r.key)).toEqual(['revenue', 'operating', 'maintenance', 'balance']);
    const by = Object.fromEntries(rows.map((r) => [r.key, r.amountM]));
    expect(by).toEqual({ revenue: null, operating: 10, maintenance: 3, balance: null });
  });

  it('solde = recettes - exploitation - entretien', () => {
    const rows = financeRows(kpis({ revenueM: 25, balanceM: 12 }));
    const by = Object.fromEntries(rows.map((r) => [r.key, r.amountM]));
    expect(by.balance).toBe(12);
    expect(by.balance).toBe((by.revenue ?? 0) - (by.operating ?? 0) - (by.maintenance ?? 0));
  });
});

describe('capexBreakdown', () => {
  it('réseau vide : aucun poste', () => {
    expect(capexBreakdown(EMPTY_NETWORK)).toEqual([]);
  });

  it('postes non nuls, décroissants, dont la somme est le total', () => {
    const n = network();
    const items = capexBreakdown(n);
    expect(items.length).toBeGreaterThan(2);
    expect(items.every((i) => i.amountM > 0)).toBe(true);
    for (let i = 1; i < items.length; i++)
      expect((items[i - 1]?.amountM ?? 0) >= (items[i]?.amountM ?? 0)).toBe(true);
    const sum = items.reduce((s, i) => s + i.amountM, 0);
    expect(Math.abs(sum - networkCapex(n).total)).toBeLessThan(1e-9);
    expect(networkCost(n, () => ({ lengthM: 0 })).total).not.toBeCloseTo(sum);
  });
});
