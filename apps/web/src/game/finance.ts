import type { CostBreakdown } from '@trains/engine';
import type { Network } from '@trains/shared';
import { networkCapex, type NetworkKpis } from '../demand/kpis.ts';

export type CapexKey = Exclude<keyof CostBreakdown, 'total'>;
export type FinanceKey = 'revenue' | 'operating' | 'maintenance' | 'balance';

/** Compte annuel (M€/an) ; recettes et solde sont inconnus sans demande. */
export function financeRows(kpis: NetworkKpis): { key: FinanceKey; amountM: number | null }[] {
  return [
    { key: 'revenue', amountM: kpis.revenueM },
    { key: 'operating', amountM: kpis.operatingM },
    { key: 'maintenance', amountM: kpis.maintenanceM },
    { key: 'balance', amountM: kpis.balanceM },
  ];
}

/** Investissement par poste du modèle de coûts, non nuls, du plus au moins coûteux (M€). */
export function capexBreakdown(network: Network): { key: CapexKey; amountM: number }[] {
  const { total: _total, ...items } = networkCapex(network);
  return (Object.keys(items) as CapexKey[])
    .map((key) => ({ key, amountM: items[key] }))
    .filter((item) => item.amountM > 0)
    .sort((a, b) => b.amountM - a.amountM);
}
