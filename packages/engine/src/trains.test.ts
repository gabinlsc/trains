import { describe, expect, it } from 'vitest';
import { trainsAt, type TrainService } from './trains.ts';

const line = (over: Partial<TrainService> = {}): TrainService => ({
  lineId: 'L1',
  stopDistancesM: [0, 10_000],
  stops: [
    { arrivalS: 0, departureS: 0 },
    { arrivalS: 600, departureS: 600 },
  ],
  headwayMin: 60,
  firstDepartureMin: 6 * 60,
  lastDepartureMin: 22 * 60,
  ...over,
});

describe('trainsAt', () => {
  it('place un train aller et un retour à mi-parcours', () => {
    const r = trainsAt([line()], 6 * 60 + 5);
    expect(r).toHaveLength(2);
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 5000, direction: 0 });
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 5000, direction: 1 });
  });

  it('aucun train avant le premier départ', () => {
    expect(trainsAt([line()], 5 * 60 + 59)).toEqual([]);
  });

  it('train au départ à la position 0 (aller) et au terminus (retour)', () => {
    const r = trainsAt([line()], 6 * 60);
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 0, direction: 0 });
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 10_000, direction: 1 });
  });

  it('encore en service à 22 h 09, plus à 22 h 11', () => {
    expect(trainsAt([line()], 22 * 60 + 9)).toHaveLength(2);
    expect(trainsAt([line()], 22 * 60 + 11)).toEqual([]);
  });

  it('plusieurs trains simultanés quand la durée dépasse la cadence', () => {
    const s = line({
      headwayMin: 30,
      stops: [
        { arrivalS: 0, departureS: 0 },
        { arrivalS: 70 * 60, departureS: 70 * 60 },
      ],
    });
    const forward = trainsAt([s], 7 * 60 + 30).filter((p) => p.direction === 0);
    expect(forward).toHaveLength(3);
  });

  it('reste à l’arrêt entre arrivée et départ, et miroite le retour', () => {
    const s = line({
      stopDistancesM: [0, 4000, 10_000],
      stops: [
        { arrivalS: 0, departureS: 0 },
        { arrivalS: 300, departureS: 360 },
        { arrivalS: 660, departureS: 660 },
      ],
    });
    const r = trainsAt([s], 6 * 60 + 5 + 30 / 60);
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 4000, direction: 0 });
    // retour : à t = 330 s il est entre arrivée (660-360=300) et départ (660-300=360) à 4000 m
    expect(r).toContainEqual({ lineId: 'L1', distanceM: 4000, direction: 1 });
  });

  it('interpole aller et retour sur des tronçons inégaux, horaire asymétrique', () => {
    const s = line({
      stopDistancesM: [0, 4000, 10_000],
      stops: [
        { arrivalS: 0, departureS: 0 },
        { arrivalS: 200, departureS: 260 },
        { arrivalS: 860, departureS: 860 },
      ],
    });
    const at = (sec: number) => trainsAt([s], 6 * 60 + sec / 60);
    const dist = (sec: number, direction: 0 | 1) =>
      at(sec).find((p) => p.direction === direction)?.distanceM as number;
    // Aller, t = 100 s : tronçon 0->4000 sur 200 s, moitié => 2000 m.
    expect(dist(100, 0)).toBeCloseTo(2000, 6);
    // Aller, t = 500 s : tronçon 4000->10000 de 260 à 860 s, f = 240/600 = 0,4 => 6400 m.
    expect(dist(500, 0)).toBeCloseTo(6400, 6);
    // Retour miroir : arrêts à 0 s (10000 m), 600-660 s (4000 m), 860 s (0 m).
    // t = 100 s : f = 100/600 => 10000 - 6000/6 = 9000 m.
    expect(dist(100, 1)).toBeCloseTo(9000, 6);
    // t = 500 s : f = 500/600 => 10000 - 5000 = 5000 m.
    expect(dist(500, 1)).toBeCloseTo(5000, 6);
  });

  it('renvoie [] pour les services invalides', () => {
    expect(trainsAt([], 400)).toEqual([]);
    expect(
      trainsAt([line({ stops: [{ arrivalS: 0, departureS: 0 }], stopDistancesM: [0] })], 400),
    ).toEqual([]);
    expect(trainsAt([line({ stops: [], stopDistancesM: [] })], 400)).toEqual([]);
    expect(trainsAt([line({ headwayMin: 0 })], 400)).toEqual([]);
    expect(trainsAt([line({ stopDistancesM: [0] })], 400)).toEqual([]);
  });
});
