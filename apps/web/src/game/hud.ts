import type { DemandResult } from '@trains/engine';
import type { NetworkKpis } from '../demand/kpis.ts';
import { formatMoney } from '../editor/money.ts';

export interface HudFigures {
  /** Part du train dans les déplacements ; null sans demande ou marché nul. */
  railShare: number | null;
  capex: string;
  balance: string | null;
  tripsPerDay: string | null;
  co2: string | null;
}

const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Chiffres du bandeau ; `null` quand la demande est indisponible. */
export function hudFigures(kpis: NetworkKpis, demand: DemandResult | null): HudFigures {
  const railShare =
    demand && demand.marketTripsPerDay > 0
      ? demand.railTripsPerDay / demand.marketTripsPerDay
      : null;
  return {
    railShare,
    capex: formatMoney(kpis.capexM),
    balance: demand && kpis.balanceM !== null ? formatMoney(kpis.balanceM) : null,
    tripsPerDay: demand && kpis.tripsPerDay !== null ? integer.format(kpis.tripsPerDay) : null,
    co2: demand && kpis.co2AvoidedT !== null ? `${integer.format(kpis.co2AvoidedT)} t` : null,
  };
}

/** Heure du jeu au format « 07:42 ». */
export function formatClock(minuteOfDay: number): string {
  const total = Math.floor(minuteOfDay);
  const hours = Math.floor(total / 60) % 24;
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
