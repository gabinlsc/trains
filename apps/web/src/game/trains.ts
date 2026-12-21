import {
  haversineDistance,
  initialBearing,
  type LngLat,
  type TimetableStop,
  type TrainPosition,
  type TrainService,
} from '@trains/engine';
import type { Network } from '@trains/shared';
import type { FeatureCollection, Point } from 'geojson';
import { smoothedPath } from '../editor/geometry.ts';
import { analyseLine } from '../editor/service.ts';

/** Tracé d'une ligne, de son premier à son dernier arrêt, avec abscisses cumulées. */
interface LinePath {
  coords: LngLat[];
  /** Abscisse (m) de chaque sommet depuis le premier arrêt. */
  cumulativeM: number[];
  /** Abscisse de chaque arrêt. */
  stopDistancesM: number[];
  stops: TimetableStop[];
}

const cache = new WeakMap<Network, Map<string, LinePath | null>>();

function buildPath(network: Network, lineId: string): LinePath | null {
  const line = network.lines[lineId];
  if (!line) return null;
  const service = analyseLine(network, line);
  if (!service.stops || service.stops.length < 2) return null;
  const coords: LngLat[] = [];
  const cumulativeM: number[] = [];
  const stopDistancesM = [0];
  let total = 0;
  for (const leg of service.route.legs) {
    if (!leg) return null;
    for (const step of leg.steps) {
      const segment = network.segments[step.segment];
      if (!segment) return null;
      const path = smoothedPath(network, segment);
      const ordered = step.reversed ? [...path].reverse() : path;
      for (const p of ordered) {
        const last = coords.at(-1);
        if (last?.[0] === p[0] && last[1] === p[1]) continue;
        if (last) total += haversineDistance(last, p);
        coords.push(p);
        cumulativeM.push(total);
      }
    }
    stopDistancesM.push(total);
  }
  if (stopDistancesM.length !== service.stops.length || coords.length < 2) return null;
  return { coords, cumulativeM, stopDistancesM, stops: service.stops };
}

function linePath(network: Network, lineId: string): LinePath | null {
  let byLine = cache.get(network);
  if (!byLine) {
    byLine = new Map();
    cache.set(network, byLine);
  }
  if (!byLine.has(lineId)) byLine.set(lineId, buildPath(network, lineId));
  return byLine.get(lineId) ?? null;
}

/** Services des lignes circulables ; distances le long des tronçons lissés. */
export function trainServices(network: Network): TrainService[] {
  const out: TrainService[] = [];
  for (const line of Object.values(network.lines)) {
    const path = linePath(network, line.id);
    if (!path) continue;
    out.push({
      lineId: line.id,
      stopDistancesM: path.stopDistancesM,
      stops: path.stops,
      headwayMin: line.headwayMin,
      firstDepartureMin: line.firstDepartureMin,
      lastDepartureMin: line.lastDepartureMin,
    });
  }
  return out;
}

export type TrainFeatures = FeatureCollection<
  Point,
  { lineId: string; color: string; bearing: number }
>;

/** Point et cap du tracé à l'abscisse `distanceM`. */
function sample(path: LinePath, distanceM: number): { at: LngLat; bearing: number } {
  const { coords, cumulativeM } = path;
  const d = Math.min(Math.max(distanceM, 0), cumulativeM.at(-1) as number);
  let lo = 0;
  let hi = coords.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((cumulativeM[mid] as number) <= d) lo = mid;
    else hi = mid;
  }
  const a = coords[lo] as LngLat;
  const b = coords[hi] as LngLat;
  const span = (cumulativeM[hi] as number) - (cumulativeM[lo] as number);
  const f = span > 0 ? (d - (cumulativeM[lo] as number)) / span : 0;
  return {
    at: [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])],
    bearing: initialBearing(a, b),
  };
}

/** Points GeoJSON des trains en circulation, orientés dans leur sens de marche. */
export function trainFeatures(
  network: Network,
  services: readonly TrainService[],
  positions: readonly TrainPosition[],
): TrainFeatures {
  const known = new Set(services.map((s) => s.lineId));
  const features: TrainFeatures['features'] = [];
  for (const p of positions) {
    const line = network.lines[p.lineId];
    if (!line || !known.has(p.lineId)) continue;
    const path = linePath(network, p.lineId);
    if (!path) continue;
    const { at, bearing } = sample(path, p.distanceM);
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [at[0], at[1]] },
      properties: {
        lineId: p.lineId,
        color: line.color,
        bearing: p.direction === 1 ? (bearing + 180) % 360 : bearing,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}
