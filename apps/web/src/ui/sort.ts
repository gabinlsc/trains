export type SortDirection = 'ascending' | 'descending';

export interface SortableColumn<R> {
  cell: (row: R) => string;
  sortValue?: (row: R) => number | string;
}

const collator = new Intl.Collator('fr', { numeric: true });

function compareValues(a: number | string, b: number | string): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/** Trie une copie des lignes ; les égalités gardent leur ordre d'origine. */
export function sortRows<R>(
  rows: readonly R[],
  column: SortableColumn<R>,
  direction: SortDirection,
): R[] {
  const key = column.sortValue ?? column.cell;
  const sign = direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => sign * compareValues(key(a), key(b)));
}
