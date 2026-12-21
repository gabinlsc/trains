import { polylineLength, type TrainService } from '@trains/engine';
import {
  addLine,
  addNode,
  addSegment,
  EMPTY_NETWORK,
  type Network,
  type Segment,
} from '@trains/shared';
import { describe, expect, it } from 'vitest';
import { smoothedPath } from '../editor/geometry.ts';
import { trainFeatures, trainServices, type TrainFeatures } from './trains.ts';

const station = { type: 'gare' as const, platforms: 2, terminus: false };

function network(electrification: 'ac25k' | 'none' = 'ac25k'): Network {
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', station }).network;
  n = addNode(n, [2.4, 47], { id: 'n_bbbbbb', station }).network;
  n = addNode(n, [2.4, 47.3], { id: 'n_cccccc', station }).network;
  const spec = {
    tracks: 2 as const,
    gauge: 'standard' as const,
    electrification,
    signalling: 'bal' as const,
    designSpeedKmh: 160,
  };
  n = addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa', spec }).network;
  n = addSegment(n, 'n_bbbbbb', 'n_cccccc', { id: 's_bbbbbb', spec }).network;
  return addLine(
    n,
    {
      name: 'Test',
      code: 'T1',
      color: '#0072ce',
      stock: 'regional-electrique',
      stops: ['n_aaaaaa', 'n_bbbbbb'],
      headwayMin: 30,
      firstDepartureMin: 6 * 60,
      lastDepartureMin: 22 * 60,
    },
    { id: 'l_aaaaaa' },
  ).network;
}

function length(n: Network, id: string): number {
  return polylineLength(smoothedPath(n, n.segments[id] as Segment));
}

describe('trainServices', () => {
  it('fournit un service pour une ligne circulable, mesuré sur le tracé lissé', () => {
    const n = network();
    const services = trainServices(n);
    expect(services).toHaveLength(1);
    const s = services[0] as TrainService;
    expect(s.lineId).toBe('l_aaaaaa');
    expect(s.stopDistancesM[0]).toBe(0);
    expect(s.stopDistancesM.at(-1)).toBeCloseTo(length(n, 's_aaaaaa'), 3);
    expect(s.headwayMin).toBe(30);
    expect(s.firstDepartureMin).toBe(360);
    expect(s.lastDepartureMin).toBe(1320);
    expect(s.stops).toHaveLength(2);
  });

  it('cumule les distances sur plusieurs intervalles', () => {
    let n = network();
    n = addLine(
      n,
      {
        name: 'Trois',
        code: 'T2',
        color: '#ff0000',
        stock: 'regional-electrique',
        stops: ['n_aaaaaa', 'n_bbbbbb', 'n_cccccc'],
        headwayMin: 30,
        firstDepartureMin: 360,
        lastDepartureMin: 1320,
      },
      { id: 'l_bbbbbb' },
    ).network;
    const s = trainServices(n).find((x) => x.lineId === 'l_bbbbbb') as TrainService;
    expect(s.stopDistancesM).toHaveLength(3);
    expect(s.stopDistancesM[1]).toBeCloseTo(length(n, 's_aaaaaa'), 3);
    expect(s.stopDistancesM[2]).toBeCloseTo(length(n, 's_aaaaaa') + length(n, 's_bbbbbb'), 3);
  });

  it('ignore une ligne non circulable', () => {
    expect(trainServices(network('none'))).toEqual([]);
  });
});

describe('trainFeatures', () => {
  it('place un train à mi-distance au milieu du tronçon droit, couleur de la ligne', () => {
    const n = network();
    const services = trainServices(n);
    const total = (services[0] as TrainService).stopDistancesM.at(-1) as number;
    const fc = trainFeatures(n, services, [
      { lineId: 'l_aaaaaa', distanceM: total / 2, direction: 0 },
    ]);
    expect(fc.features).toHaveLength(1);
    const f = fc.features[0] as TrainFeatures['features'][number];
    expect(f.properties.color).toBe('#0072ce');
    expect(f.properties.lineId).toBe('l_aaaaaa');
    const [lng, lat] = f.geometry.coordinates as [number, number];
    // 1 m ~ 1.3e-5 degré de longitude à 47 N
    expect(Math.abs(lng - 2.2)).toBeLessThan(1.3e-5);
    expect(Math.abs(lat - 47)).toBeLessThan(1e-5);
    expect(f.properties.bearing).toBeCloseTo(90, 0);
  });

  it('retourne le cap pour un train retour', () => {
    const n = network();
    const services = trainServices(n);
    const fc = trainFeatures(n, services, [{ lineId: 'l_aaaaaa', distanceM: 100, direction: 1 }]);
    expect(fc.features[0]?.properties.bearing).toBeCloseTo(270, 0);
  });

  it("ignore un train dont la ligne n'a pas de service", () => {
    const n = network();
    const fc = trainFeatures(n, trainServices(n), [
      { lineId: 'l_zzzzzz', distanceM: 10, direction: 0 },
    ]);
    expect(fc.features).toEqual([]);
  });
});
