import { polylineLength, type DemandResult } from '@trains/engine';
import type { Network } from '@trains/shared';
import { smoothedPath } from '../editor/geometry.ts';
import type { MessageKey } from '../i18n/index.ts';
import type { PanelTab } from './session.svelte.ts';

export interface TutorialContext {
  network: Network;
  demand: DemandResult | null;
  visitedTabs: ReadonlySet<PanelTab>;
}

export type TutorialStepId =
  'track5km' | 'twoStations' | 'firstLine' | 'headway' | 'trips1000' | 'openStats';

export interface TutorialStep {
  id: TutorialStepId;
  label: MessageKey;
  target: number;
  /** Valeur courante : km de voie, gares, lignes, 0/1, voyageurs par jour. */
  progress: (ctx: TutorialContext) => number;
}

/** Longueur de voie (km), tronçons lissés : sans le coût du bilan complet du réseau. */
function trackKm(network: Network): number {
  let meters = 0;
  for (const segment of Object.values(network.segments))
    meters += polylineLength(smoothedPath(network, segment));
  return meters / 1000;
}

/** Cadence maximale (minutes) qui compte comme « un train toutes les 30 minutes ». */
const FREQUENT_HEADWAY_MIN = 30;

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: 'track5km',
    label: 'goals.track5km',
    target: 5,
    progress: (ctx) => trackKm(ctx.network),
  },
  {
    id: 'twoStations',
    label: 'goals.twoStations',
    target: 2,
    progress: (ctx) =>
      Object.values(ctx.network.nodes).filter((node) => node.kind === 'station').length,
  },
  {
    id: 'firstLine',
    label: 'goals.firstLine',
    target: 1,
    progress: (ctx) => Object.keys(ctx.network.lines).length,
  },
  {
    id: 'headway',
    label: 'goals.headway',
    target: 1,
    progress: (ctx) =>
      Object.values(ctx.network.lines).some((line) => line.headwayMin <= FREQUENT_HEADWAY_MIN)
        ? 1
        : 0,
  },
  {
    id: 'trips1000',
    label: 'goals.trips1000',
    target: 1000,
    progress: (ctx) => ctx.demand?.railTripsPerDay ?? 0,
  },
  {
    id: 'openStats',
    label: 'goals.openStats',
    target: 1,
    progress: (ctx) => (ctx.visitedTabs.has('stats') ? 1 : 0),
  },
];

export const TUTORIAL_KEY = 'rdf.tutorial.v1';

export interface TutorialState {
  done: ReadonlySet<TutorialStepId>;
  hidden: boolean;
}

const IDS = new Set<string>(TUTORIAL_STEPS.map((step) => step.id));

function defaultStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Lit l'état enregistré ; stockage absent ou illisible : état vide. */
export function loadTutorial(storage = defaultStorage()): TutorialState {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(TUTORIAL_KEY) ?? 'null');
    if (typeof raw === 'object' && raw !== null) {
      const { done, hidden } = raw as { done?: unknown; hidden?: unknown };
      return {
        done: new Set(
          Array.isArray(done)
            ? done.filter((id): id is TutorialStepId => typeof id === 'string' && IDS.has(id))
            : [],
        ),
        hidden: hidden === true,
      };
    }
  } catch {
    // Valeur corrompue ou stockage bloqué : on repart de zéro.
  }
  return { done: new Set(), hidden: false };
}

/** Enregistre l'état ; en mode privé ou stockage plein, l'état reste en mémoire. */
export function saveTutorial(state: TutorialState, storage = defaultStorage()): void {
  try {
    storage?.setItem(TUTORIAL_KEY, JSON.stringify({ done: [...state.done], hidden: state.hidden }));
  } catch {
    // Ignoré : le tutoriel fonctionne sans persistance.
  }
}
