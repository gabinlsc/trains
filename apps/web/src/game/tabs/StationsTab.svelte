<script lang="ts">
  import { assignZones } from '@trains/engine';
  import { demandInputs } from '../../demand/inputs.ts';
  import { t } from '../../i18n/index.ts';
  import DataTable from '../../ui/DataTable.svelte';
  import type { GameSession } from '../session.svelte.ts';
  import { stationRows, type StationRow } from '../stations.ts';

  let { session }: { session: GameSession } = $props();
  const store = $derived(session.editor);
  const available = $derived(session.demand.status !== 'unavailable');
  const demand = $derived(available ? session.demand.result : null);
  const rows = $derived(stationRows(store.network, demand, 'boardings'));

  const count = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const figure = (value: number | null): string => (value === null ? '–' : count.format(value));

  let sortKey = $state<string | undefined>(undefined);

  const columns = [
    {
      key: 'name',
      label: t('stations.name'),
      cell: (row: StationRow) => row.name,
      sortValue: (row: StationRow) => row.name,
    },
    {
      key: 'lines',
      label: t('stations.lines'),
      cell: (row: StationRow) => row.lineCodes.join(' ') || '–',
      sortValue: (row: StationRow) => row.lineCodes.length,
    },
    {
      key: 'boardings',
      label: t('stations.boardings'),
      numeric: true,
      cell: (row: StationRow) => figure(row.boardings),
      sortValue: (row: StationRow) => row.boardings ?? Number.NEGATIVE_INFINITY,
    },
  ];

  /** Gare sélectionnée : une seule, et c'est bien une gare. */
  const selected = $derived.by((): StationRow | null => {
    if (store.selection.size !== 1) return null;
    const [id] = [...store.selection];
    return rows.find((row) => row.id === id) ?? null;
  });

  /** Communes rattachées à la gare, d'après les communes chargées par la demande. */
  const communes = $derived.by((): number | null => {
    const id = selected?.id;
    const zones = session.demand.zones;
    if (!id || !demand || zones.length === 0) return null;
    return assignZones(zones, demandInputs(store.network).stations).filter((zone) => zone === id)
      .length;
  });

  function pick(row: StationRow): void {
    store.select(row.id);
    const node = store.network.nodes[row.id];
    if (node) session.focus(node.position);
  }
</script>

<section class="stations" aria-label={t('stations.title')}>
  {#if !available && rows.length > 0}
    <p class="muted" role="status">{t('stations.unavailable')}</p>
  {/if}
  <DataTable
    label={t('stations.title')}
    {columns}
    {rows}
    bind:sortKey
    onrowclick={pick}
    empty={t('stations.empty')}
  />

  {#if selected}
    <section class="card" aria-label={t('stations.detail', { name: selected.name })}>
      <h3>{selected.name}</h3>
      <dl>
        <dt>{t('stations.lines')}</dt>
        <dd>{selected.lineCodes.join(' ') || t('stations.noLines')}</dd>
        <dt>{t('stations.boardings')}</dt>
        <dd>{available ? figure(selected.boardings) : t('stations.unavailable')}</dd>
        {#if available}
          <dt>{t('stations.catchment')}</dt>
          <dd>
            {communes === null ? '–' : t('stations.communes', { count: count.format(communes) })}
          </dd>
          <dt>{t('stations.population')}</dt>
          <dd>{figure(selected.population)}</dd>
          <dt>{t('stations.access')}</dt>
          <dd>
            {selected.accessMin === null
              ? '–'
              : t('stations.accessValue', { minutes: decimal.format(selected.accessMin) })}
          </dd>
        {/if}
      </dl>
    </section>
  {/if}
</section>

<style>
  .stations {
    display: grid;
    gap: var(--space-3);
    font-size: 0.875rem;
  }
  .muted {
    margin: 0;
    color: var(--text-muted);
  }
  .card {
    padding: var(--space-3);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    background: var(--bg);
  }
  h3 {
    margin: 0 0 var(--space-2);
    font-size: 1rem;
  }
  dl {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-1) var(--space-3);
    margin: 0;
  }
  dt {
    color: var(--text-muted);
  }
  dd {
    margin: 0;
    font-family: var(--font-mono);
    text-align: right;
  }
</style>
