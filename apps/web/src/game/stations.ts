import type { DemandResult } from '@trains/engine';
import type { Id, Network } from '@trains/shared';
import { t } from '../i18n/index.ts';

export type StationSort = 'boardings' | 'lines' | 'name';

export interface StationRow {
  id: Id;
  name: string;
  /** Indices des lignes qui desservent la gare, triés. */
  lineCodes: string[];
  /** Montées par jour ; null sans demande calculée. */
  boardings: number | null;
  /** Population rabattue sur la gare ; null sans demande. */
  population: number | null;
  /** Communes du bassin ; null sans demande. */
  communes: number | null;
  /** Temps d'accès moyen (min) ; null sans demande. */
  accessMin: number | null;
}

const collator = new Intl.Collator('fr', { numeric: true });

/** Les gares du réseau (bifurcations et points de passage exclus), triées. */
export function stationRows(
  network: Network,
  demand: DemandResult | null,
  sort: StationSort,
): StationRow[] {
  const lines = Object.values(network.lines);
  const rows = Object.values(network.nodes)
    .filter((node) => node.kind === 'station' && node.station)
    .map((node): StationRow => {
      const catchment = demand?.catchments[node.id];
      return {
        id: node.id,
        name: node.name ?? t('stations.unnamed'),
        lineCodes: lines
          .filter((line) => line.stops.includes(node.id))
          .map((line) => line.code)
          .sort(collator.compare),
        boardings: demand ? (demand.boardings[node.id] ?? 0) : null,
        population: catchment ? catchment.population : null,
        communes: catchment ? catchment.communes : null,
        accessMin: catchment ? catchment.accessMin : null,
      };
    });
  const byName = (a: StationRow, b: StationRow): number => collator.compare(a.name, b.name);
  return rows.sort((a, b) => {
    if (sort === 'boardings' && a.boardings !== null && b.boardings !== null) {
      return b.boardings - a.boardings || byName(a, b);
    }
    if (sort === 'lines') return b.lineCodes.length - a.lineCodes.length || byName(a, b);
    return byName(a, b);
  });
}
