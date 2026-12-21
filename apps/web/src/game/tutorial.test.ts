import { addLine, addNode, addSegment, EMPTY_NETWORK, type Network } from '@trains/shared';
import type { DemandResult } from '@trains/engine';
import { describe, expect, it } from 'vitest';
import type { PanelTab } from './session.svelte.ts';
import {
  loadTutorial,
  saveTutorial,
  TUTORIAL_KEY,
  TUTORIAL_STEPS,
  type TutorialContext,
  type TutorialStepId,
} from './tutorial.ts';

const station = { type: 'gare' as const, platforms: 2, terminus: false };
const LINE = {
  name: 'Transversale',
  code: 'X',
  color: '#0072ce',
  stock: 'regional-electrique',
  headwayMin: 60,
  firstDepartureMin: 360,
  lastDepartureMin: 1320,
};

function twoStations(): Network {
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', station }).network;
  // ≈ 6,8 km à cette latitude.
  n = addNode(n, [2.09, 47], { id: 'n_bbbbbb', station }).network;
  return addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa' }).network;
}

function withLine(headwayMin: number): Network {
  return addLine(
    twoStations(),
    { ...LINE, headwayMin, stops: ['n_aaaaaa', 'n_bbbbbb'] },
    { id: 'l_aaaaaa' },
  ).network;
}

function ctx(network: Network, extra: Partial<TutorialContext> = {}): TutorialContext {
  return { network, demand: null, visitedTabs: new Set<PanelTab>(['build']), ...extra };
}

function progress(id: TutorialStepId, context: TutorialContext): number {
  const step = TUTORIAL_STEPS.find((s) => s.id === id);
  if (!step) throw new Error(id);
  return step.progress(context);
}

describe('étapes du tutoriel', () => {
  it('ont les cibles du plan', () => {
    expect(TUTORIAL_STEPS.map((s) => [s.id, s.target])).toEqual([
      ['track5km', 5],
      ['twoStations', 2],
      ['firstLine', 1],
      ['headway', 1],
      ['trips1000', 1000],
      ['openStats', 1],
    ]);
  });

  it('sont toutes à zéro sur un réseau vide', () => {
    for (const step of TUTORIAL_STEPS) expect(step.progress(ctx(EMPTY_NETWORK))).toBe(0);
  });

  it('comptent la voie et les gares', () => {
    const c = ctx(twoStations());
    expect(progress('track5km', c)).toBeGreaterThanOrEqual(5);
    expect(progress('track5km', c)).toBeLessThan(10);
    expect(progress('twoStations', c)).toBe(2);
    expect(progress('firstLine', c)).toBe(0);
  });

  it('exigent une cadence de 30 min ou moins', () => {
    expect(progress('firstLine', ctx(withLine(60)))).toBe(1);
    expect(progress('headway', ctx(withLine(60)))).toBe(0);
    expect(progress('headway', ctx(withLine(31)))).toBe(0);
    expect(progress('headway', ctx(withLine(30)))).toBe(1);
  });

  it('lisent les voyageurs de la demande, 0 sans demande', () => {
    const demand = { railTripsPerDay: 1234 } as DemandResult;
    expect(progress('trips1000', ctx(EMPTY_NETWORK, { demand }))).toBe(1234);
    expect(progress('trips1000', ctx(EMPTY_NETWORK))).toBe(0);
  });

  it('détectent la visite de l’onglet Statistiques', () => {
    const visited = new Set<PanelTab>(['build', 'stats']);
    expect(progress('openStats', ctx(EMPTY_NETWORK, { visitedTabs: visited }))).toBe(1);
  });
});

function memory(initial?: string): Pick<Storage, 'getItem' | 'setItem'> & { value: string | null } {
  return {
    value: initial ?? null,
    getItem() {
      return this.value;
    },
    setItem(_key, v) {
      this.value = v;
    },
  };
}

describe('persistance du tutoriel', () => {
  it('relit les étapes faites et le masquage', () => {
    const store = memory();
    saveTutorial({ done: new Set(['firstLine']), hidden: true }, store);
    expect(loadTutorial(store)).toEqual({ done: new Set(['firstLine']), hidden: true });
    expect(JSON.parse(store.value ?? '')).toEqual({ done: ['firstLine'], hidden: true });
  });

  it('ignore les valeurs corrompues ou inconnues', () => {
    expect(loadTutorial(memory('{pas du json'))).toEqual({ done: new Set(), hidden: false });
    expect(loadTutorial(memory('{"done":["firstLine","zzz",3],"hidden":"oui"}'))).toEqual({
      done: new Set(['firstLine']),
      hidden: false,
    });
  });

  it('fonctionne sans stockage ou si l’écriture échoue', () => {
    expect(loadTutorial(null)).toEqual({ done: new Set(), hidden: false });
    expect(() => {
      saveTutorial({ done: new Set(), hidden: false }, null);
    }).not.toThrow();
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => {
      saveTutorial({ done: new Set(), hidden: true }, full);
    }).not.toThrow();
    expect(TUTORIAL_KEY).toBe('rdf.tutorial.v1');
  });
});
