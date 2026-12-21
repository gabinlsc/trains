import { describe, expect, it } from 'vitest';
import type { DemandResult } from '@trains/engine';
import type { NetworkKpis } from '../demand/kpis.ts';
import { formatClock, hudFigures } from './hud.ts';

const kpis: NetworkKpis = {
  trackKm: 10,
  stations: 2,
  lines: 1,
  capexM: 1500,
  maintenanceM: 5,
  fleet: 2,
  fleetCostM: 20,
  operatingM: 10,
  tripsPerDay: 2000,
  passengerKmPerYear: 1e6,
  revenueM: 40,
  balanceM: 25,
  co2AvoidedT: 1234,
};

function demand(rail: number, market: number): DemandResult {
  return { railTripsPerDay: rail, marketTripsPerDay: market } as DemandResult;
}

describe('hudFigures', () => {
  it('sans demande, ne chiffre que le coût du réseau', () => {
    const figures = hudFigures(
      { ...kpis, tripsPerDay: null, balanceM: null, co2AvoidedT: null },
      null,
    );
    expect(figures.railShare).toBeNull();
    expect(figures.balance).toBeNull();
    expect(figures.tripsPerDay).toBeNull();
    expect(figures.co2).toBeNull();
    expect(figures.capex).toBe('1,5 Md€');
  });

  it('calcule la part du train à partir de la demande', () => {
    expect(hudFigures(kpis, demand(2000, 5000)).railShare).toBeCloseTo(0.4);
  });

  it('ignore un marché nul', () => {
    expect(hudFigures(kpis, demand(0, 0)).railShare).toBeNull();
  });

  it('formate les chiffres de la demande', () => {
    const figures = hudFigures(kpis, demand(2000, 5000));
    expect(figures.balance).toBe('25 M€');
    expect(figures.tripsPerDay).toContain('2');
    expect(figures.co2).toContain('1');
  });
});

describe('formatClock', () => {
  it('affiche HH:MM', () => {
    expect(formatClock(462)).toBe('07:42');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(1439)).toBe('23:59');
    expect(formatClock(359.9)).toBe('05:59');
  });
});
