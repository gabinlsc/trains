<script lang="ts">
  import { routeCompatibility, routeSegments } from '@trains/engine';
  import {
    departuresPerDay,
    ROLLING_STOCK,
    rollingStockById,
    type Line,
    type TrackSpec,
  } from '@trains/shared';
  import type { DemandModel } from '../demand/model.svelte.ts';
  import { t } from '../i18n/index.ts';
  import { handleLinkClick, ROUTES } from '../lib/router.svelte.ts';
  import ProgressBar from '../ui/ProgressBar.svelte';
  import { formatMoney } from './money.ts';
  import { analyseLine, clockTime, formatDuration } from './service.ts';
  import type { EditorStore } from './store.svelte.ts';

  let { store, demand }: { store: EditorStore; demand: DemandModel } = $props();
  const count = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });

  const HEADWAYS = [10, 15, 20, 30, 60, 120, 240] as const;
  const km = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

  const line = $derived(store.activeLine ? store.network.lines[store.activeLine] : undefined);
  const load = $derived(line ? demand.result?.lines[line.id] : undefined);

  const details = $derived.by(() => {
    if (!line) return null;
    const service = analyseLine(store.network, line);
    const route = service.route;
    const specs = routeSegments(route)
      .map((step) => store.network.segments[step.segment]?.spec)
      .filter((spec): spec is TrackSpec => spec !== undefined);
    const stock = rollingStockById(line.stock);
    return {
      route,
      service,
      stock,
      compatibility: stock ? routeCompatibility(stock, specs) : null,
      stopNames: line.stops.map((id) => store.network.nodes[id]?.name ?? t('inspector.station')),
    };
  });

  const time = (minutes: number): string =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const minutes = (value: string): number | null => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };

  const SCHEMA_STEP = 32;
  const schemaWidth = (count: number): number => Math.max(1, count - 1) * SCHEMA_STEP + 16;
  const schemaX = (index: number, count: number): number =>
    count < 2 ? 8 : 8 + index * SCHEMA_STEP;

  function patch(current: Line, change: Partial<Line>, mergeKey?: string): void {
    store.updateLine(current.id, change, mergeKey);
  }
</script>

{#if line && details}
  <div class="detail" role="group" aria-label={t('lines.settings', { code: line.code })}>
    <svg
      class="schema"
      viewBox="0 0 {schemaWidth(line.stops.length)} 16"
      role="img"
      aria-label={t('lines.schema')}
    >
      <line x1="8" y1="8" x2={schemaWidth(line.stops.length) - 8} y2="8" stroke={line.color} />
      {#each line.stops as _, i (i)}
        <circle cx={schemaX(i, line.stops.length)} cy="8" r="5" class="stop" stroke={line.color} />
      {/each}
    </svg>
    <label class="field">
      {t('lines.name')}
      <input
        type="text"
        maxlength="60"
        value={line.name}
        onchange={(event) => {
          const name = event.currentTarget.value.trim();
          if (name) patch(line, { name });
        }}
      />
    </label>
    <div class="row">
      <label class="field">
        {t('lines.code')}
        <input
          type="text"
          maxlength="8"
          value={line.code}
          onchange={(event) => {
            const code = event.currentTarget.value.trim();
            if (code) patch(line, { code });
          }}
        />
      </label>
      <label class="field">
        {t('lines.color')}
        <input
          type="color"
          value={line.color}
          onchange={(event) => {
            patch(line, { color: event.currentTarget.value.toLowerCase() });
          }}
        />
      </label>
    </div>
    <label class="field">
      {t('lines.stock')}
      <select
        value={line.stock}
        onchange={(event) => {
          patch(line, { stock: event.currentTarget.value });
        }}
      >
        {#each ROLLING_STOCK.filter((s) => s.category !== 'fret') as stock (stock.id)}
          <option value={stock.id}>{stock.name}</option>
        {/each}
      </select>
    </label>
    <div class="row">
      <label class="field">
        {t('lines.headway')}
        <select
          value={line.headwayMin}
          onchange={(event) => {
            patch(line, { headwayMin: Number(event.currentTarget.value) });
          }}
        >
          {#each HEADWAYS as headway (headway)}
            <option value={headway}>{t('lines.every', { minutes: headway })}</option>
          {/each}
        </select>
      </label>
      <label class="field">
        {t('lines.first')}
        <input
          type="time"
          value={time(line.firstDepartureMin)}
          onchange={(event) => {
            const value = minutes(event.currentTarget.value);
            if (value !== null && value <= line.lastDepartureMin)
              patch(line, { firstDepartureMin: value });
          }}
        />
      </label>
      <label class="field">
        {t('lines.last')}
        <input
          type="time"
          value={time(line.lastDepartureMin)}
          onchange={(event) => {
            const value = minutes(event.currentTarget.value);
            if (value !== null && value >= line.firstDepartureMin)
              patch(line, { lastDepartureMin: value });
          }}
        />
      </label>
    </div>
    <p class="muted">
      {t('lines.summary', {
        km: km.format(details.route.lengthM / 1000),
        departures: departuresPerDay(line),
      })}
    </p>
    {#if details.service.tripS !== null && details.service.averageKmh !== null}
      <p class="figure">
        {t('lines.trip', {
          duration: formatDuration(details.service.tripS),
          speed: Math.round(details.service.averageKmh),
        })}
      </p>
      <p class="muted">
        {t('lines.fleet', {
          count: details.service.fleet ?? 0,
          price: formatMoney(details.service.fleetCostM ?? 0),
          operating: formatMoney(details.service.operatingCostM ?? 0),
        })}
      </p>
    {/if}
    {#if load}
      <p class="figure">
        {t('lines.ridership', {
          trips: count.format(load.tripsPerDay),
          revenue: formatMoney(load.revenueM),
        })}
      </p>
      <ProgressBar
        value={load.peakLoadFactor}
        color={line.color}
        label={t('lines.loadFactor', { value: percent.format(load.peakLoadFactor) })}
      />
      <p class="muted">
        {t('lines.loadFactor', { value: percent.format(load.peakLoadFactor) })}
      </p>
    {:else if demand.status === 'loading' || demand.status === 'computing'}
      <p class="muted" role="status">{t('lines.demandPending')}</p>
    {:else if demand.status === 'unavailable'}
      <p class="muted">{t('lines.demandUnavailable')}</p>
    {/if}
    <ol class="stops" aria-label={t('lines.timetable')}>
      {#each details.stopNames as name, i (i)}
        {@const stop = details.service.stops?.[i]}
        <li>
          <span>{name}</span>
          {#if stop}
            <time>{clockTime(line.firstDepartureMin, stop.departureS)}</time>
          {/if}
        </li>
      {/each}
    </ol>
    {#if !details.route.ok}
      <p class="warn" role="status">
        {t('lines.unreachable', {
          stops: details.route.unreachable
            .map((i) => `${details.stopNames[i] ?? ''} → ${details.stopNames[i + 1] ?? ''}`)
            .join(', '),
        })}
      </p>
    {/if}
    {#if details.compatibility && !details.compatibility.ok}
      <p class="warn" role="status">
        {details.compatibility.issues.map((issue) => t(`lines.issues.${issue}`)).join(' ')}
      </p>
    {/if}
    <a class="catalogue" href={ROUTES.rollingStock} onclick={handleLinkClick}
      >{t('lines.catalogue')}</a
    >
    <button
      type="button"
      class="danger"
      onclick={() => {
        store.removeLine(line.id);
      }}>{t('lines.delete')}</button
    >
  </div>
{/if}

<style>
  .detail {
    display: grid;
    gap: var(--space-2);
    font-size: 0.875rem;
  }

  .schema {
    max-width: 100%;
    height: 1rem;
    overflow: visible;
  }

  .schema line {
    stroke-width: 4;
    stroke-linecap: round;
  }

  .stop {
    fill: var(--surface);
    stroke-width: 3;
  }

  .row {
    display: flex;
    gap: var(--space-2);
  }

  .field {
    display: grid;
    flex: 1;
    gap: var(--space-1);
    font-weight: 600;
  }

  input,
  select {
    min-width: 0;
    font: inherit;
    font-weight: 400;
  }

  .stops {
    margin: 0;
    padding: 0 0 0 var(--space-6);
  }

  .stops li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
  }

  time {
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .figure {
    margin: 0;
    font-weight: 600;
  }

  .muted {
    margin: 0;
    color: var(--text-muted);
  }

  .warn {
    margin: 0;
    padding-left: var(--space-2);
    border-left: 3px solid #f2a900;
  }

  .catalogue {
    color: var(--text);
    font-weight: 600;
  }

  .danger {
    justify-self: start;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--signal);
    border-radius: var(--radius-s);
    background: none;
    color: var(--text);
    font: inherit;
    cursor: pointer;
  }
</style>
