<script lang="ts" generics="R">
  import { t } from '../i18n/index.ts';
  import { sortRows, type SortDirection } from './sort.ts';

  interface Column {
    key: string;
    label: string;
    numeric?: boolean;
    cell: (row: R) => string;
    sortValue?: (row: R) => number | string;
  }
  interface Props {
    label: string;
    columns: Column[];
    rows: R[];
    sortKey?: string;
    onrowclick?: (row: R) => void;
    empty: string;
  }

  let { label, columns, rows, sortKey = $bindable(), onrowclick, empty }: Props = $props();

  let direction = $state<SortDirection>('ascending');

  const sorted = $derived.by(() => {
    const col = columns.find((c) => c.key === sortKey);
    return col ? sortRows(rows, col, direction) : rows;
  });

  function sortBy(key: string): void {
    if (sortKey === key) direction = direction === 'ascending' ? 'descending' : 'ascending';
    else {
      sortKey = key;
      direction = 'ascending';
    }
  }
</script>

{#if rows.length === 0}
  <p class="empty">{empty}</p>
{:else}
  <table>
    <caption class="sr">{label}</caption>
    <thead>
      <tr>
        {#each columns as col (col.key)}
          <th
            scope="col"
            aria-sort={sortKey === col.key ? direction : 'none'}
            class:num={col.numeric}
          >
            <button
              type="button"
              aria-label={t('ui.sortBy', { column: col.label })}
              onclick={() => {
                sortBy(col.key);
              }}
            >
              {col.label}
            </button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each sorted as row, i (i)}
        <tr class:click={onrowclick !== undefined}>
          {#each columns as col, c (col.key)}
            <td class:num={col.numeric} class:figure={col.numeric}>
              {#if onrowclick && c === 0}
                <button
                  type="button"
                  class="cell"
                  onclick={() => {
                    onrowclick(row);
                  }}
                >
                  {col.cell(row)}
                </button>
              {:else}
                {col.cell(row)}
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{/if}

<style>
  table {
    width: 100%;
    border-collapse: collapse;
    font: 0.85rem var(--font-sans);
    color: var(--text);
  }
  th,
  td {
    padding: var(--space-2);
    text-align: left;
    border-bottom: 1px solid var(--border);
  }
  .num {
    text-align: right;
  }
  th button,
  .cell {
    font: inherit;
    font-weight: 600;
    color: inherit;
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    text-align: inherit;
  }
  th button:focus-visible,
  .cell:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  tr.click:hover {
    background: var(--land);
  }
  .empty {
    margin: 0;
    padding: var(--space-4);
    color: var(--text-muted);
    font: 0.9rem var(--font-sans);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
