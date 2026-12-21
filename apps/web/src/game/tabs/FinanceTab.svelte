<script lang="ts">
  import { networkKpis } from '../../demand/kpis.ts';
  import { formatMoney } from '../../editor/money.ts';
  import { t } from '../../i18n/index.ts';
  import BarChart from '../../ui/BarChart.svelte';
  import StatTile from '../../ui/StatTile.svelte';
  import { capexBreakdown, financeRows } from '../finance.ts';
  import type { GameSession } from '../session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  const network = $derived(session.editor.network);
  const available = $derived(session.demand.status !== 'unavailable');
  const kpis = $derived(networkKpis(network, available ? session.demand.result : null));
  const rows = $derived(financeRows(kpis));
  const capex = $derived(capexBreakdown(network));
  const empty = $derived(capex.length === 0 && kpis.lines === 0);

  const amount = (value: number | null): string =>
    value === null
      ? '–'
      : value < 0
        ? `−${t('finance.perYear', { amount: formatMoney(-value) })}`
        : t('finance.perYear', { amount: formatMoney(value) });
</script>

<section class="finance" aria-label={t('finance.title')}>
  {#if empty}
    <p class="empty">{t('finance.empty')}</p>
    <p class="muted">{t('finance.emptyHint')}</p>
  {:else}
    <h3>{t('finance.account')}</h3>
    {#if !available}
      <p class="muted" role="status">{t('finance.unavailable')}</p>
    {/if}
    <dl class="account">
      {#each rows as row (row.key)}
        <div class="row" class:total={row.key === 'balance'}>
          <dt>{t(`finance.rows.${row.key}`)}</dt>
          <dd class="figure">{amount(row.amountM)}</dd>
        </div>
      {/each}
    </dl>

    <h3>{t('finance.capex')}</h3>
    <StatTile label={t('finance.capexTotal')} value={formatMoney(kpis.capexM)} tone="highlight" />
    <BarChart
      label={t('finance.capex')}
      bars={capex.map((item) => ({
        label: t(`finance.capexItems.${item.key}`),
        value: item.amountM,
      }))}
      format={formatMoney}
    />

    <h3>{t('finance.fleet')}</h3>
    <p class="figure">
      {t('finance.fleetValue', { count: kpis.fleet, price: formatMoney(kpis.fleetCostM) })}
    </p>
    <p class="muted note">{t('finance.note')}</p>
  {/if}
</section>

<style>
  .finance {
    display: grid;
    gap: var(--space-2);
    font-size: 0.875rem;
  }
  h3 {
    margin: var(--space-2) 0 0;
    font-size: 0.9375rem;
  }
  p {
    margin: 0;
  }
  .muted {
    color: var(--text-muted);
  }
  .note {
    font-size: 0.8125rem;
  }
  .account {
    display: grid;
    gap: var(--space-1);
    margin: 0;
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-1) 0;
    border-bottom: 1px solid var(--border);
  }
  .row.total {
    font-weight: 700;
    border-bottom: 0;
  }
  dd {
    margin: 0;
  }
</style>
