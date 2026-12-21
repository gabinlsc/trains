import { describe, expect, it } from 'vitest';
import {
  assignZones,
  carCost,
  catchments,
  computeDemand,
  railShare,
  type DemandLine,
  type Zone,
} from './demand.ts';
import { haversineDistance, type LngLat } from './geo.ts';

const PARIS: LngLat = [2.3522, 48.8566];
const LYON: LngLat = [4.8357, 45.764];
const DIJON: LngLat = [5.0415, 47.322];
const FAR: LngLat = [-1.5536, 47.2184];

const ZONES: Zone[] = [
  { population: 6_500_000, position: PARIS },
  // Banlieue à 10 km : rabattue sur Paris.
  { population: 2_000_000, position: [2.35, 48.95] },
  { population: 1_660_000, position: LYON },
  { population: 160_000, position: DIJON },
  { population: 320_000, position: FAR },
];

const STATIONS = [
  { id: 'paris', position: PARIS },
  { id: 'lyon', position: LYON },
  { id: 'dijon', position: DIJON },
  { id: 'nantes', position: FAR },
];

function line(id: string, stops: string[], minutesPerKm: number, headwayMin = 60): DemandLine {
  const positions = new Map(STATIONS.map((s) => [s.id, s.position]));
  const lengths = stops
    .slice(1)
    .map((stop, i) =>
      haversineDistance(positions.get(stops[i] as string) as LngLat, positions.get(stop) as LngLat),
    );
  return {
    id,
    stops,
    legLengthsM: lengths,
    legTimesS: lengths.map((m) => (m / 1000) * minutesPerKm * 60),
    headwayMin,
    farePerKm: 0.11,
    dailyCapacity: 20_000,
  };
}

describe('rabattement', () => {
  it('rattache chaque commune à la gare la plus proche dans le rayon', () => {
    const area = catchments(ZONES, STATIONS);
    expect(area.get('paris')?.population).toBe(8_500_000);
    expect(area.get('paris')?.accessMin).toBeGreaterThan(5);
    expect(area.get('lyon')?.population).toBe(1_660_000);
    expect(catchments(ZONES, [{ id: 'x', position: [0, 0] }]).get('x')?.population).toBe(0);
  });

  it('compte les communes du bassin, sans celles sans habitant', () => {
    const area = catchments([...ZONES, { population: 0, position: PARIS }], STATIONS);
    expect(area.get('paris')?.communes).toBe(2);
    expect(area.get('lyon')?.communes).toBe(1);
    expect(catchments(ZONES, [{ id: 'x', position: [0, 0] }]).get('x')?.communes).toBe(0);
  });
});

describe('partage modal', () => {
  it('donne la moitié du marché à coût égal et l’essentiel quand le train est deux fois plus rapide', () => {
    expect(railShare(100, 100)).toBeCloseTo(0.5);
    expect(railShare(120, 240)).toBeGreaterThan(0.7);
    expect(railShare(400, 200)).toBeLessThan(0.1);
    expect(railShare(Infinity, 100)).toBe(0);
  });

  it('chiffre la voiture en temps et en argent', () => {
    // 400 km à vol d'oiseau : 520 km de route, ≈ 5 h 20, et 104 € de frais
    // partagés entre 1,6 occupants.
    expect(carCost(400_000)).toBeCloseTo(312 + 10 + (65 * 60) / 25, 0);
    expect(carCost(5_000)).toBeLessThan(40);
  });
});

describe('demande et affectation', () => {
  it('produit un trafic Paris – Lyon de l’ordre de 25 000 voyageurs par jour', () => {
    // LGV : 0,25 min/km, soit 240 km/h de moyenne.
    const result = computeDemand(ZONES, STATIONS, [line('lgv', ['paris', 'lyon'], 0.25, 30)]);
    expect(result.railTripsPerDay).toBeGreaterThan(15_000);
    expect(result.railTripsPerDay).toBeLessThan(40_000);
    expect(result.railTripsPerDay).toBeLessThan(result.marketTripsPerDay);
    const lgv = result.lines.lgv;
    expect(lgv?.tripsPerDay).toBeCloseTo(result.railTripsPerDay);
    expect(lgv?.revenueM).toBeGreaterThan(0);
    expect(result.boardings.paris).toBeGreaterThan(0);
    expect(result.topPairs[0]).toMatchObject({ from: 'lyon', to: 'paris' });
  });

  it('attire davantage avec une ligne plus rapide et plus fréquente', () => {
    const slow = computeDemand(ZONES, STATIONS, [line('l', ['paris', 'lyon'], 0.6, 120)]);
    const fast = computeDemand(ZONES, STATIONS, [line('l', ['paris', 'lyon'], 0.25, 30)]);
    expect(fast.railTripsPerDay).toBeGreaterThan(slow.railTripsPerDay * 1.25);
  });

  it('achemine avec correspondance et ignore les gares non reliées', () => {
    const result = computeDemand(
      ZONES,
      STATIONS,
      [
        line('a', ['paris', 'dijon'], 0.3),
        line('b', ['dijon', 'lyon'], 0.3),
        line('c', ['nantes', 'nantes-bis'].slice(0, 1).concat('nantes'), 0.3),
      ].slice(0, 2),
    );
    const viaDijon = result.topPairs.find((p) => p.from === 'lyon' && p.to === 'paris');
    expect(viaDijon?.tripsPerDay).toBeGreaterThan(0);
    // Le trafic Paris – Lyon charge les deux lignes.
    expect(result.lines.a?.tripsPerDay).toBeGreaterThan(viaDijon?.tripsPerDay ?? 0);
    expect(result.lines.b?.tripsPerDay).toBeGreaterThan(viaDijon?.tripsPerDay ?? 0);
    expect(result.boardings.nantes).toBeUndefined();
    expect(result.lines.a?.peakLoadFactor).toBeGreaterThan(0);
  });

  it('donne la matrice des temps entre les plus grandes gares', () => {
    const result = computeDemand(ZONES, STATIONS, [
      line('a', ['paris', 'dijon'], 0.3, 60),
      line('b', ['dijon', 'lyon'], 0.3, 60),
    ]);
    const { stations, minutes } = result.matrix;
    expect(stations[0]).toBe('paris');
    const paris = stations.indexOf('paris');
    const lyon = stations.indexOf('lyon');
    const dijon = stations.indexOf('dijon');
    expect(minutes[paris]?.[paris]).toBe(0);
    // Deux attentes de 30 min et les deux trajets.
    const direct = (minutes[paris]?.[dijon] ?? 0) + (minutes[dijon]?.[lyon] ?? 0);
    expect(minutes[paris]?.[lyon]).toBeCloseTo(direct);
    expect(minutes[lyon]?.[paris]).toBeCloseTo(minutes[paris]?.[lyon] ?? 0);
    expect(stations).not.toContain('nantes');
  });
});

describe('part du train par commune', () => {
  const lgv = line('lgv', ['paris', 'lyon'], 0.25, 30);

  it('donne une part par commune, dans l’ordre des communes', () => {
    const result = computeDemand(ZONES, STATIONS, [lgv]);
    expect(result.zoneShares).toHaveLength(ZONES.length);
    // Dijon et Nantes ne sont pas desservies : hors rayon d'une gare desservie.
    expect(result.zoneShares[3]).toBe(0);
    expect(result.zoneShares[4]).toBe(0);
  });

  it('applique la même part aux communes d’une même gare', () => {
    const { zoneShares } = computeDemand(ZONES, STATIONS, [lgv]);
    expect(zoneShares[0]).toBeGreaterThan(0);
    expect(zoneShares[1]).toBe(zoneShares[0]);
  });

  it('égale la part globale quand une seule relation existe', () => {
    const result = computeDemand(ZONES, STATIONS, [lgv]);
    const global = result.railTripsPerDay / result.marketTripsPerDay;
    for (const i of [0, 1, 2]) {
      expect(result.zoneShares[i]).toBeGreaterThan(0);
      expect(result.zoneShares[i]).toBeLessThan(1);
      expect(result.zoneShares[i]).toBeCloseTo(global, 9);
    }
  });

  it('vaut 0 partout sans ligne', () => {
    const result = computeDemand(ZONES, STATIONS, []);
    expect(result.zoneShares).toEqual(ZONES.map(() => 0));
  });

  it('pondère par le marché de chaque gare d’origine', () => {
    const stops = ['paris', 'dijon', 'lyon'];
    const result = computeDemand(ZONES, STATIONS, [line('l', stops, 0.25, 30)]);
    const served = STATIONS.filter((st) => stops.includes(st.id));
    const area = catchments(ZONES, served);
    const pos = new Map(STATIONS.map((st) => [st.id, st.position]));
    const l = line('l', stops, 0.25, 30);
    // Part attendue d'une origine : somme des trajets train sur somme du marché.
    const expected = (origin: string): number => {
      let rail = 0;
      let market = 0;
      for (const dest of stops.filter((id) => id !== origin)) {
        const a = area.get(origin) as { population: number; accessMin: number };
        const b = area.get(dest) as { population: number; accessMin: number };
        const crow = haversineDistance(pos.get(origin) as LngLat, pos.get(dest) as LngLat);
        const km = Math.max(crow / 1000, 10);
        const trips = (3.5e-4 * a.population * b.population) / (km * km) / 2;
        const [lo, hi] = [stops.indexOf(origin), stops.indexOf(dest)].sort();
        let seconds = 0;
        let meters = 0;
        for (let k = lo as number; k < (hi as number); k++) {
          seconds += l.legTimesS[k] as number;
          meters += l.legLengthsM[k] as number;
        }
        const ride = 15 + seconds / 60 + ((meters / 1000) * 0.11 * 60) / 25;
        market += trips;
        rail += trips * railShare(a.accessMin + ride + b.accessMin + 30, carCost(crow));
      }
      return rail / market;
    };
    const shares = new Map(stops.map((id) => [id, expected(id)]));
    // Paris, Lyon et Dijon : zones 0 et 1 (Paris), 2 (Lyon), 3 (Dijon).
    expect(result.zoneShares[0]).toBeCloseTo(shares.get('paris') as number, 9);
    expect(result.zoneShares[1]).toBeCloseTo(shares.get('paris') as number, 9);
    expect(result.zoneShares[2]).toBeCloseTo(shares.get('lyon') as number, 9);
    expect(result.zoneShares[3]).toBeCloseTo(shares.get('dijon') as number, 9);
    expect(result.zoneShares[4]).toBe(0);
    expect(shares.get('paris')).not.toBeCloseTo(shares.get('dijon') as number, 3);
    expect(shares.get('paris')).not.toBeCloseTo(shares.get('lyon') as number, 3);
  });

  it('assigne les communes à leur gare, ou à aucune', () => {
    expect(assignZones(ZONES, STATIONS)).toEqual(['paris', 'paris', 'lyon', 'dijon', 'nantes']);
    expect(assignZones(ZONES, [STATIONS[0] as (typeof STATIONS)[number]])).toEqual([
      'paris',
      'paris',
      null,
      null,
      null,
    ]);
  });
});
