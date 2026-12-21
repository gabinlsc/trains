import type { SaveStatus } from '../storage/persistence.svelte.ts';

/** Statut de sauvegarde à signaler lors d'une transition, ou null s'il n'y a rien à dire. */
export function saveNotice(previous: SaveStatus, next: SaveStatus): SaveStatus | null {
  if (next === previous) return null;
  return next === 'error' || next === 'unavailable' ? next : null;
}
