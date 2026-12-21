<script lang="ts">
  import { minRadiusForSpeed } from '@trains/engine';
  import {
    ElectrificationSchema,
    SignallingSchema,
    GaugeSchema,
    TRACK_COUNTS,
  } from '@trains/shared';
  import Inspector from '../../editor/Inspector.svelte';
  import type { Tool } from '../../editor/store.svelte.ts';
  import { t } from '../../i18n/index.ts';
  import { icons, type IconName } from '../../ui/icons.ts';
  import Segmented from '../../ui/Segmented.svelte';
  import type { GameSession } from '../session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  const store = $derived(session.editor);

  const SPEEDS = [100, 160, 220, 320] as const;
  const fmt = new Intl.NumberFormat('fr-FR');

  const tools: { tool: Tool; icon: IconName }[] = [
    { tool: 'draw', icon: 'voie' },
    { tool: 'station', icon: 'gare' },
    { tool: 'junction', icon: 'bifurcation' },
    { tool: 'line', icon: 'ligne' },
    { tool: 'select', icon: 'selection' },
    { tool: 'delete', icon: 'demolir' },
  ];

  const hint = $derived(
    store.tool === 'draw'
      ? t('editor.drawHint')
      : store.tool === 'line'
        ? t('editor.lineHint')
        : t(`editor.${store.tool}Hint`),
  );

  /** Segmented ne manipule que des chaînes : conversion du nombre de voies. */
  function setTracks(value: string): void {
    const tracks = TRACK_COUNTS.find((n) => String(n) === value);
    if (tracks) store.spec = { ...store.spec, tracks };
  }
</script>

<div class="build">
  {#if session.small}
    <p class="hint">{t('panel.readOnly')}</p>
  {:else}
    <div class="tools" role="toolbar" aria-label={t('editor.toolbar')}>
      {#each tools as { tool, icon } (tool)}
        <button
          type="button"
          class="tool"
          aria-pressed={store.tool === tool}
          aria-label={t(`editor.tools.${tool}`)}
          title={t(`editor.tools.${tool}`)}
          onclick={() => {
            store.setTool(tool);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[icon]} /></svg>
          <span>{t(`editor.tools.${tool}`).replace(/ \(.*\)$/, '')}</span>
        </button>
      {/each}
    </div>

    <p class="hint">{hint}</p>
    {#if store.tool === 'line'}
      <p class="count">{t('editor.lineStops', { count: store.lineDraft.length })}</p>
    {/if}

    {#if store.tool === 'draw'}
      <div class="settings" role="group" aria-label={t('editor.drawTitle')}>
        <label class="field">
          {t('editor.speed')}
          <select
            value={store.spec.designSpeedKmh}
            onchange={(event) => {
              store.spec = { ...store.spec, designSpeedKmh: Number(event.currentTarget.value) };
            }}
          >
            {#each SPEEDS as speed (speed)}
              <option value={speed}>{speed} km/h</option>
            {/each}
          </select>
        </label>
        <p class="radius">
          {t('editor.radius', { radius: fmt.format(minRadiusForSpeed(store.spec.designSpeedKmh)) })}
        </p>
        <Segmented
          label={t('editor.tracksSetting')}
          options={TRACK_COUNTS.map((n) => ({
            value: String(n),
            label: String(n),
            aria: t(`trackCounts.${n}`),
          }))}
          bind:value={() => String(store.spec.tracks), setTracks}
        />
        <label class="field">
          {t('editor.electrificationSetting')}
          <select
            value={store.spec.electrification}
            onchange={(event) => {
              store.spec = {
                ...store.spec,
                electrification: ElectrificationSchema.parse(event.currentTarget.value),
              };
            }}
          >
            {#each ElectrificationSchema.options as value (value)}
              <option {value}>{t(`electrifications.${value}`)}</option>
            {/each}
          </select>
        </label>
        <label class="field">
          {t('editor.signallingSetting')}
          <select
            value={store.spec.signalling}
            onchange={(event) => {
              store.spec = {
                ...store.spec,
                signalling: SignallingSchema.parse(event.currentTarget.value),
              };
            }}
          >
            {#each SignallingSchema.options as value (value)}
              <option {value}>{t(`signallings.${value}`)}</option>
            {/each}
          </select>
        </label>
        <label class="field">
          {t('editor.gaugeSetting')}
          <select
            value={store.spec.gauge}
            onchange={(event) => {
              store.spec = { ...store.spec, gauge: GaugeSchema.parse(event.currentTarget.value) };
            }}
          >
            {#each GaugeSchema.options as value (value)}
              <option {value}>{t(`gauges.${value}`)}</option>
            {/each}
          </select>
        </label>
      </div>
    {/if}
  {/if}

  {#if !session.small}
    <Inspector {store} demand={session.demand} />
  {/if}

  <button
    type="button"
    class="profile"
    aria-pressed={session.profileOpen}
    onclick={() => {
      session.profileOpen = !session.profileOpen;
    }}
  >
    {t('editor.profile')}
  </button>
</div>

<style>
  .build {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .tools {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }
  .tool {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: var(--space-2) var(--space-1);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    background: var(--surface);
    color: var(--text);
    font: 600 0.75rem var(--font-sans);
    cursor: pointer;
  }
  .tool:hover {
    box-shadow: 2px 2px 0 var(--text);
  }
  .tool[aria-pressed='true'] {
    background: var(--inverse-bg);
    color: var(--inverse-text);
  }
  .tool:focus-visible,
  .profile:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  svg {
    width: 1.5rem;
    height: 1.5rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .hint,
  .count,
  .radius {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.8125rem;
  }
  .settings {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    font-size: 0.875rem;
  }
  .field {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  select {
    font: inherit;
    font-weight: 400;
  }
  .profile {
    min-height: 2.25rem;
    border: var(--border-strong);
    border-radius: var(--radius-m);
    background: var(--surface);
    color: var(--text);
    font: 600 0.85rem var(--font-sans);
    cursor: pointer;
  }
  .profile[aria-pressed='true'] {
    background: var(--inverse-bg);
    color: var(--inverse-text);
  }
</style>
