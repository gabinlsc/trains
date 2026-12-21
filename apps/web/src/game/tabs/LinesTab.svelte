<script lang="ts">
  import LinesPanel from '../../editor/LinesPanel.svelte';
  import { formatMoney } from '../../editor/money.ts';
  import { t } from '../../i18n/index.ts';
  import { lineRows } from '../lines.ts';
  import type { GameSession } from '../session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  const store = $derived(session.editor);
  const rows = $derived(lineRows(store.network, session.demand.result));
  const count = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
</script>

<section class="lines" aria-label={t('lines.title')}>
  <button
    type="button"
    class="new"
    aria-pressed={store.tool === 'line'}
    onclick={() => {
      store.setTool('line');
    }}>{t('lines.new')}</button
  >
  {#if store.tool === 'line'}
    <p class="muted">{t('editor.lineHint')}</p>
    <p class="muted">{t('editor.lineStops', { count: store.lineDraft.length })}</p>
  {/if}

  {#if rows.length === 0}
    <p class="empty">{t('lines.empty')}</p>
    <p class="muted">{t('lines.emptyHint')}</p>
  {:else}
    <ul class="list" aria-label={t('lines.list')}>
      {#each rows as row (row.id)}
        <li>
          <button
            type="button"
            aria-pressed={store.activeLine === row.id}
            onclick={() => {
              store.activeLine = store.activeLine === row.id ? null : row.id;
            }}
          >
            <span class="code" style:background={row.color}>{row.code}</span>
            <span class="main">
              <span class="name">{row.name}</span>
              <span class="muted">{row.headwayLabel}</span>
            </span>
            <span class="figures">
              {#if !row.runnable}
                <span class="badge">{t('lines.notRunnable')}</span>
              {/if}
              {#if row.tripsPerDay !== null}
                <span>{t('lines.trips', { count: count.format(row.tripsPerDay) })}</span>
              {/if}
              {#if row.resultM !== null}
                <span>{t('lines.result', { amount: formatMoney(row.resultM) })}</span>
              {/if}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <LinesPanel {store} demand={session.demand} />
</section>

<style>
  .lines {
    display: grid;
    gap: var(--space-3);
    font-size: 0.875rem;
  }
  .new {
    justify-self: start;
    min-height: 2.5rem;
    padding: 0 var(--space-4);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    background: var(--signal-yellow);
    color: #13213a;
    font: 600 0.9rem var(--font-sans);
    cursor: pointer;
  }
  .new:focus-visible,
  .list button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .empty {
    margin: 0;
    font-weight: 600;
  }
  .muted {
    margin: 0;
    color: var(--text-muted);
  }
  .list {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .list button {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-2);
    border: 1px solid var(--border);
    border-radius: var(--radius-s);
    background: none;
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .list button[aria-pressed='true'],
  .list button:hover {
    background: var(--bg);
  }
  .code {
    min-width: 2.25rem;
    padding: 0 var(--space-1);
    border-radius: var(--radius-s);
    color: #fff;
    font-weight: 700;
    text-align: center;
  }
  .main,
  .figures {
    display: grid;
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .figures {
    justify-items: end;
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }
  .name {
    font-weight: 600;
  }
  .badge {
    padding: 0 var(--space-1);
    border: 1px solid var(--signal);
    border-radius: var(--radius-s);
    font-family: var(--font-sans);
    font-weight: 600;
  }
</style>
