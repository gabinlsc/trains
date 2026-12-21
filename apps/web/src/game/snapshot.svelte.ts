import type { Network } from '@trains/shared';

/**
 * Instantané du réseau pour les calculs coûteux (bandeau, objectifs, trains) :
 * suit le réseau aussitôt, sauf pendant un glisser où il ne se rafraîchit
 * qu'au plus tous les `intervalMs`, puis rattrape à la fin du déplacement.
 */
export class NetworkSnapshot {
  network = $state.raw<Network>() as Network;
  private latest: Network;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastAt = Number.NEGATIVE_INFINITY;
  private readonly intervalMs: number;

  constructor(initial: Network, intervalMs = 250) {
    this.network = initial;
    this.latest = initial;
    this.intervalMs = intervalMs;
  }

  /** À appeler à chaque changement du réseau ou de l'état de déplacement. */
  sync(network: Network, moving: boolean): void {
    this.latest = network;
    if (!moving) {
      this.commit();
      return;
    }
    const wait = this.lastAt + this.intervalMs - Date.now();
    if (wait <= 0) this.commit();
    else
      this.timer ??= setTimeout(() => {
        this.commit();
      }, wait);
  }

  dispose(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private commit(): void {
    this.dispose();
    this.lastAt = Date.now();
    this.network = this.latest;
  }
}
