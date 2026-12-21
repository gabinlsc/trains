import type { TimetableStop } from './travel.ts';

export interface TrainService {
  lineId: string;
  /** Abscisse curviligne de chaque arrêt depuis le premier arrêt (m), croissante. */
  stopDistancesM: readonly number[];
  stops: readonly TimetableStop[]; // horaire d'un train, sens aller
  headwayMin: number;
  firstDepartureMin: number; // minutes depuis minuit
  lastDepartureMin: number;
}

/**
 * `direction` : 0 = aller (dans l'ordre des arrêts), 1 = retour.
 * `distanceM` est toujours mesurée depuis le premier arrêt (0 au premier arrêt),
 * dans les deux sens : un train retour va de la distance du dernier arrêt vers 0.
 */
export interface TrainPosition {
  lineId: string;
  distanceM: number;
  direction: 0 | 1;
}

interface Waypoint extends TimetableStop {
  distanceM: number;
}

/** Position le long de l'horaire à `elapsedS`, ou null hors service. */
function positionAt(points: readonly Waypoint[], elapsedS: number): number | null {
  for (let i = 0; i < points.length; i++) {
    const p = points[i] as Waypoint;
    if (elapsedS >= p.arrivalS && elapsedS <= p.departureS) return p.distanceM;
    const next = points[i + 1];
    if (next && elapsedS > p.departureS && elapsedS < next.arrivalS) {
      const f = (elapsedS - p.departureS) / (next.arrivalS - p.departureS);
      return p.distanceM + f * (next.distanceM - p.distanceM);
    }
  }
  return null;
}

/** Trains en circulation à `minuteOfDay` (minutes depuis minuit, [0, 1440)). */
export function trainsAt(services: readonly TrainService[], minuteOfDay: number): TrainPosition[] {
  const out: TrainPosition[] = [];
  for (const s of services) {
    const n = s.stops.length;
    if (n < 2 || s.stopDistancesM.length !== n || !(s.headwayMin > 0)) continue;
    const totalS = (s.stops[n - 1] as TimetableStop).arrivalS;
    if (!(totalS > 0)) continue;
    const forward: Waypoint[] = s.stops.map((st, k) => ({
      ...st,
      distanceM: s.stopDistancesM[k] as number,
    }));
    const back: Waypoint[] = forward
      .map((w) => ({
        arrivalS: totalS - w.departureS,
        departureS: totalS - w.arrivalS,
        distanceM: w.distanceM,
      }))
      .reverse();
    const durationMin = totalS / 60;
    const kMin = Math.max(
      0,
      Math.ceil((minuteOfDay - durationMin - s.firstDepartureMin) / s.headwayMin),
    );
    for (
      let d = s.firstDepartureMin + kMin * s.headwayMin;
      d <= s.lastDepartureMin && d <= minuteOfDay;
      d += s.headwayMin
    ) {
      const elapsedS = (minuteOfDay - d) * 60;
      if (elapsedS >= totalS) continue;
      const a = positionAt(forward, elapsedS);
      if (a !== null) out.push({ lineId: s.lineId, distanceM: a, direction: 0 });
      const b = positionAt(back, elapsedS);
      if (b !== null) out.push({ lineId: s.lineId, distanceM: b, direction: 1 });
    }
  }
  return out;
}
