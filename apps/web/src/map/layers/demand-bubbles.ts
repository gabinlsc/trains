import type { Feature, FeatureCollection, Point } from 'geojson';
import type { LayerSpecification } from 'maplibre-gl';
import type { Theme } from '../style.ts';
import type { Table } from './data.ts';

export interface BubbleProperties {
  population: number;
  share: number;
}

/** Couleurs du jeu : orange pour la voiture, sarcelle pour le train. */
const CAR = '#E4703A';
const TRAIN = '#13897F';
/** Demande indisponible : gris neutre, jamais confondu avec « personne ne prend le train ». */
const UNKNOWN = '#8A8F98';
/** Valeur de `share` des bulles quand la demande est indisponible. */
export const UNKNOWN_SHARE = -1;
/** Part du train à partir de laquelle une commune est entièrement teintée « train ». */
const FULL_TRAIN_SHARE = 0.3;
/** Racine de la population de la plus grande commune (Paris, environ 2,1 M). */
const SQRT_MAX_POPULATION = 1500;

/**
 * Une bulle par commune de la table, dans l'ordre : `shares[i]` est la part du
 * train de la ligne i, comme les zones envoyées au moteur. Une ligne aux
 * coordonnées illisibles est ignorée sans décaler les suivantes.
 */
export function demandBubbles(
  table: Table,
  shares: readonly number[] | null | 'unavailable',
): FeatureCollection<Point, BubbleProperties> {
  const column = (name: string): number => {
    const i = table.fields.indexOf(name);
    if (i === -1) throw new Error(`colonne ${name} absente des communes`);
    return i;
  };
  const population = column('population');
  const lng = column('lng');
  const lat = column('lat');
  const features: Feature<Point, BubbleProperties>[] = [];
  table.rows.forEach((row, i) => {
    const x = row[lng];
    const y = row[lat];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x + y)) return;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [x, y] },
      properties: {
        population: Number(row[population]) || 0,
        share: shares === 'unavailable' ? UNKNOWN_SHARE : (shares?.[i] ?? 0),
      },
    });
  });
  return { type: 'FeatureCollection', features };
}

/** Rayon proportionnel à la racine de la population, de 2 px à 14 puis 28 px selon le zoom. */
const radius = (max: number): unknown[] => [
  'interpolate',
  ['linear'],
  ['sqrt', ['max', ['get', 'population'], 0]],
  0,
  2,
  SQRT_MAX_POPULATION,
  max,
];

export const DEMAND_SOURCE = 'overlay-demand';

export function bubbleLayers(_theme: Theme): LayerSpecification[] {
  return [
    {
      id: 'demand-bubbles',
      type: 'circle',
      source: DEMAND_SOURCE,
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          5,
          radius(14),
          11,
          radius(28),
        ] as never,
        'circle-color': [
          'interpolate',
          ['linear'],
          ['get', 'share'],
          UNKNOWN_SHARE,
          UNKNOWN,
          0,
          CAR,
          FULL_TRAIN_SHARE,
          TRAIN,
        ],
        'circle-opacity': 0.45,
      },
    },
  ];
}
