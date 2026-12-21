import type { Position } from '@trains/shared';
import { SvelteSet } from 'svelte/reactivity';
import { DemandModel } from '../demand/model.svelte.ts';
import { EditorStore } from '../editor/store.svelte.ts';
import { OverlayManager } from '../map/layers/overlays.svelte.ts';
import { GamePersistence } from '../storage/persistence.svelte.ts';
import { GameStorage } from '../storage/projects.ts';
import { GameClock } from './clock.svelte.ts';
import { NetworkSnapshot } from './snapshot.svelte.ts';
import { loadTutorial } from './tutorial.ts';

export type PanelTab = 'build' | 'lines' | 'stations' | 'finance' | 'stats' | 'game';

/** États d'une partie, partagés par la carte et les panneaux de l'écran de jeu. */
export class GameSession {
  readonly editor = new EditorStore();
  readonly demand = new DemandModel();
  readonly overlays = new OverlayManager();
  readonly persistence: GamePersistence;
  readonly clock = new GameClock();
  /** Réseau pour les calculs lourds : limité pendant un glisser (voir NetworkSnapshot). */
  readonly snapshot = new NetworkSnapshot(this.editor.network);
  #tab = $state<PanelTab>('build');
  /** Onglets ouverts au moins une fois (objectif « ouvrir les statistiques »). */
  readonly visitedTabs = new SvelteSet<PanelTab>(['build']);
  panelOpen = $state(true);
  /** Colonne Objectifs affichée ; masquée pour de bon une fois fermée. */
  goalsOpen = $state(false);
  /** Objectifs disponibles : faux une fois masqués pour de bon. */
  goalsAvailable = $state(true);
  /** Écran de 768 à 1279 px (ou moins) : panneau et objectifs en volets. */
  narrow = $state(false);
  /** Écran de moins de 768 px : lecture seule, sans outils de tracé. */
  small = $state(false);
  /** Carte de chaleur des montées en gare (onglet Statistiques). */
  heat = $state(false);
  /** Tiroir du profil en long déplié. */
  profileOpen = $state(true);

  get tab(): PanelTab {
    return this.#tab;
  }

  set tab(tab: PanelTab) {
    this.#tab = tab;
    this.visitedTabs.add(tab);
  }

  /** Centrage de la carte, enregistré par `MapView` tant qu'elle existe. */
  private flyTo: ((position: Position) => void) | null = null;

  constructor() {
    // Volets fermés d'emblée sur écran étroit ; décidé au démarrage seulement,
    // un choix du joueur n'est jamais écrasé par un redimensionnement.
    const media = (query: string): boolean =>
      typeof matchMedia !== 'undefined' && matchMedia(query).matches;
    const compact = media('(max-width: 1279px)');
    // Mise en page juste dès la première image ; GameScreen suit ensuite les changements.
    this.narrow = compact;
    this.small = media('(max-width: 767px)');
    this.panelOpen = !compact;
    this.goalsAvailable = !loadTutorial().hidden;
    this.goalsOpen = this.goalsAvailable && !compact;
    this.persistence = new GamePersistence(
      this.editor,
      typeof indexedDB === 'undefined' ? null : new GameStorage(indexedDB),
    );
    void this.persistence.restore();
  }

  /** Sélectionne un onglet et déplie le panneau. */
  openTab(tab: PanelTab): void {
    this.tab = tab;
    this.panelOpen = true;
  }

  /**
   * Rend visible ce qu'affichent la palette d'outils et l'inspecteur : l'onglet
   * Construire, sauf si l'onglet Gares (qui détaille ses gares) est déjà ouvert.
   */
  revealEditor(): void {
    this.openTab(this.tab === 'stations' ? 'stations' : 'build');
  }

  /** Branche (ou débranche, avec null) le centrage de la carte. */
  registerFocus(flyTo: ((position: Position) => void) | null): void {
    this.flyTo = flyTo;
  }

  /** Centre la carte sur une position ; sans carte, ne fait rien. */
  focus(position: Position): void {
    this.flyTo?.(position);
  }

  /** Écrit la sauvegarde en attente et libère le worker de demande. */
  dispose(): void {
    this.persistence.schedule.flush();
    this.snapshot.dispose();
    this.demand.dispose();
  }
}
