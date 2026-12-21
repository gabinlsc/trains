import type { DemandResult } from '@trains/engine';
import type { Id, Network } from '@trains/shared';
import { analyseLine } from '../editor/service.ts';
import { t } from '../i18n/index.ts';

export interface LineRow {
  id: Id;
  code: string;
  color: string;
  name: string;
  headwayLabel: string;
  tripsPerDay: number | null;
  /** Recettes moins exploitation annuelle (M€) ; null sans demande. */
  resultM: number | null;
  runnable: boolean;
}

/** Une ligne par entrée du tableau de l'onglet Lignes, triées par indice. */
export function lineRows(network: Network, demand: DemandResult | null): LineRow[] {
  return Object.values(network.lines)
    .map((line) => {
      const service = analyseLine(network, line);
      const load = demand?.lines[line.id];
      return {
        id: line.id,
        code: line.code,
        color: line.color,
        name: line.name,
        headwayLabel: t('lines.every', { minutes: line.headwayMin }),
        tripsPerDay: load ? load.tripsPerDay : null,
        resultM: load ? load.revenueM - (service.operatingCostM ?? 0) : null,
        runnable: service.stops !== null,
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }));
}
