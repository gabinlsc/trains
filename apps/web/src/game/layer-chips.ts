export type ChipId = 'demand' | 'real' | 'relief' | 'communes' | 'protected' | 'heat' | 'limits';

/**
 * Puces de la barre de calques et calques du catalogue qu'elles pilotent.
 * `rivers` n'a pas de puce : il reste toujours visible. « Montées en gare »
 * bascule la carte de chaleur de la session, pas un calque du catalogue.
 */
export const LAYER_CHIPS: readonly { id: ChipId; overlays: readonly string[] }[] = [
  { id: 'demand', overlays: ['demand'] },
  { id: 'real', overlays: ['real-network', 'closed-lines', 'stations'] },
  { id: 'relief', overlays: ['hillshade', 'contours'] },
  { id: 'communes', overlays: ['communes', 'urban'] },
  { id: 'protected', overlays: ['parks'] },
  { id: 'heat', overlays: [] },
  { id: 'limits', overlays: ['departments', 'regions'] },
];

/** Une puce est enfoncée si tous ses calques sont visibles. */
export function chipPressed(
  chip: { overlays: readonly string[] },
  isVisible: (id: string) => boolean,
): boolean {
  return chip.overlays.length > 0 && chip.overlays.every(isVisible);
}
