import { describe, expect, it } from 'vitest';
import { sortRows } from './sort.ts';

interface Row {
  name: string;
  amount: number;
  text: string;
}
const rows: Row[] = [
  { name: 'a', amount: 1200000, text: '1,2 M€' },
  { name: 'b', amount: 950000, text: '950 k€' },
  { name: 'c', amount: 12.25, text: '12,25' },
];
const byAmount = { cell: (r: Row) => r.text, sortValue: (r: Row) => r.amount };

describe('sortRows', () => {
  it('trie numériquement par sortValue', () => {
    expect(sortRows(rows, byAmount, 'ascending').map((r) => r.name)).toEqual(['c', 'b', 'a']);
  });

  it('inverse pour descending', () => {
    expect(sortRows(rows, byAmount, 'descending').map((r) => r.name)).toEqual(['a', 'b', 'c']);
  });

  it('retombe sur le texte de la cellule sans sortValue', () => {
    const col = { cell: (r: Row) => r.name };
    expect(sortRows([...rows].reverse(), col, 'ascending').map((r) => r.name)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('garde l’ordre d’origine pour les égalités, dans les deux sens', () => {
    const ties = [
      { name: 'x', amount: 1, text: '' },
      { name: 'y', amount: 1, text: '' },
      { name: 'z', amount: 0, text: '' },
    ];
    expect(sortRows(ties, byAmount, 'ascending').map((r) => r.name)).toEqual(['z', 'x', 'y']);
    expect(sortRows(ties, byAmount, 'descending').map((r) => r.name)).toEqual(['x', 'y', 'z']);
  });

  it('ne modifie pas le tableau d’origine', () => {
    const copy = [...rows];
    sortRows(rows, byAmount, 'ascending');
    expect(rows).toEqual(copy);
  });
});
