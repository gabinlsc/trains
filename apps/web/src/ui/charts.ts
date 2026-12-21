export interface BarRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Disposition de barres verticales dans un cadre `width` × `height`.
 * La plus grande valeur occupe toute la hauteur ; les valeurs négatives
 * comptent pour 0 et un jeu de valeurs nul ne divise pas par zéro.
 */
export function barLayout(
  values: readonly number[],
  width: number,
  height: number,
  gap: number,
): BarRect[] {
  const n = values.length;
  if (n === 0) return [];
  const w = (width - (n - 1) * gap) / n;
  const clean = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const max = Math.max(...clean);
  return clean.map((v, i) => {
    const h = max > 0 ? (v / max) * height : 0;
    return { x: i * (w + gap), y: height - h, w, h };
  });
}
