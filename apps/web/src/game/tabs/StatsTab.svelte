<script lang="ts">
  import type { DemandResult } from '@trains/engine';
  import { networkKpis } from '../../demand/kpis.ts';
  import { formatDuration } from '../../editor/service.ts';
  import { t } from '../../i18n/index.ts';
  import BarChart from '../../ui/BarChart.svelte';
  import DataTable from '../../ui/DataTable.svelte';
  import StatTile from '../../ui/StatTile.svelte';
  import { lineRows } from '../lines.ts';
  import type { GameSession } from '../session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  const network = $derived(session.editor.network);
  const available = $derived(session.demand.status !== 'unavailable');
  const pending = $derived(
    session.demand.status === 'loading' || session.demand.status === 'computing',
  );
  const demand = $derived(available ? session.demand.result : null);
  const kpis = $derived(networkKpis(network, demand));
  const empty = $derived(kpis.trackKm === 0 && kpis.stations === 0 && kpis.lines === 0);
  const matrix = $derived<DemandResult['matrix'] | undefined>(demand?.matrix);

  const count = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const km = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const big = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });
  const formatCount = (v: number): string => count.format(v);
  const orDash = (value: number | null, format: (v: number) => string): string =>
    value === null ? '–' : format(value);

  const name = (id: string): string => network.nodes[id]?.name ?? t('stations.unnamed');

  const byLine = $derived(
    lineRows(network, demand)
      .filter((row) => row.tripsPerDay !== null)
      .map((row) => ({ label: row.code, value: row.tripsPerDay ?? 0, color: row.color })),
  );

  interface Pair {
    label: string;
    trips: number;
    share: number;
  }
  const pairs = $derived<Pair[]>(
    (demand?.topPairs ?? []).slice(0, 10).map((p) => ({
      label: `${name(p.from)} – ${name(p.to)}`,
      trips: p.tripsPerDay,
      share: p.railShare,
    })),
  );
  const pairColumns = [
    {
      key: 'pair',
      label: t('stats.pair'),
      cell: (row: Pair) => row.label,
      sortValue: (row: Pair) => row.label,
    },
    {
      key: 'trips',
      label: t('stats.pairTrips'),
      numeric: true,
      cell: (row: Pair) => count.format(row.trips),
      sortValue: (row: Pair) => row.trips,
    },
    {
      key: 'share',
      label: t('stats.pairShare'),
      numeric: true,
      cell: (row: Pair) => percent.format(row.share),
      sortValue: (row: Pair) => row.share,
    },
  ];
  let sortKey = $state<string | undefined>(undefined);
</script>

<section class="stats" aria-label={t('stats.title')}>
  {#if empty}
    <p class="empty">{t('stats.empty')}</p>
    <p class="muted">{t('stats.emptyHint')}</p>
  {:else}
    {#if pending}
      <p class="muted" role="status">{t('stats.pending')}</p>
    {:else if !available}
      <p class="muted" role="status">{t('stats.unavailable')}</p>
    {/if}

    <h3>{t('stats.travellers')}</h3>
    <div class="tiles">
      <StatTile
        label={t('stats.tripsPerDay')}
        value={orDash(kpis.tripsPerDay, (v) => count.format(v))}
      />
      <StatTile
        label={t('stats.pkm')}
        value={orDash(kpis.passengerKmPerYear, (v) => big.format(v))}
      />
      <StatTile
        label={t('stats.co2')}
        value={orDash(kpis.co2AvoidedT, (v) => `${count.format(v)} t`)}
      />
      <StatTile label={t('stats.network')} value={`${km.format(kpis.trackKm)} km`} />
    </div>

    {#if byLine.length > 0}
      <BarChart label={t('stats.byLine')} bars={byLine} format={formatCount} />
    {/if}

    {#if available}
      <h3>{t('stats.pairs')}</h3>
      <DataTable
        label={t('stats.pairs')}
        columns={pairColumns}
        rows={pairs}
        bind:sortKey
        empty={t('stats.pairsEmpty')}
      />
    {/if}

    <label class="check">
      <input type="checkbox" bind:checked={session.heat} />
      {t('stats.heat')}
    </label>

    {#if matrix && matrix.stations.length >= 2}
      <h3>{t('stats.matrix')}</h3>
      <div class="scroll">
        <table>
          <caption class="sr">{t('stats.matrixCaption')}</caption>
          <thead>
            <tr>
              <td></td>
              {#each matrix.stations as id (id)}
                <th scope="col">{name(id)}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each matrix.stations as from, i (from)}
              <tr>
                <th scope="row">{name(from)}</th>
                {#each matrix.minutes[i] ?? [] as value, j (j)}
                  <td>{value === null ? '–' : i === j ? '' : formatDuration(value * 60)}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  {/if}
</section>

<style>
  .stats {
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
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--border);
    text-align: right;
    white-space: nowrap;
  }
  th[scope='row'] {
    text-align: left;
  }
  thead th {
    font-weight: 600;
    color: var(--text-muted);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
