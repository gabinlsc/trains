import type { Position } from '@trains/shared';
import { DemandModel } from '../demand/model.svelte.ts';
import { EditorStore } from '../editor/store.svelte.ts';
import { OverlayManager } from '../map/layers/overlays.svelte.ts';
import { GamePersistence } from '../storage/persistence.svelte.ts';
import { GameStorage } from '../storage/projects.ts';
import { GameClock } from './clock.svelte.ts';
import { loadTutorial } from './tutorial.ts';

export type PanelTab = 'build' | 'lines' | 'stations' | 'finance' | 'stats' | 'game';

/** États d'une partie, partagés par la carte et les panneaux de l'écran de jeu. */
export class GameSession {
  readonly editor = new EditorStore();
  readonly demand = new DemandModel();
  readonly overlays = new OverlayManager();
  readonly persistence: GamePersistence;
  readonly clock = new GameClock();
  tab = $state<PanelTab>('build');
  panelOpen = $state(true);
  /** Colonne Objectifs affichée ; masquée pour de bon une fois fermée. */
  goalsOpen = $state(!loadTutorial().hidden);
  /** Carte de chaleur des montées en gare (onglet Statistiques). */
  heat = $state(false);
  /** Tiroir du profil en long déplié. */
  profileOpen = $state(true);

  /** Centrage de la carte, enregistré par `MapView` tant qu'elle existe. */
  private flyTo: ((position: Position) => void) | null = null;

  constructor() {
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
    this.demand.dispose();
  }
}
