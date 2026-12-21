<script lang="ts">
  import { t } from '../i18n/index.ts';
  import Chip from '../ui/Chip.svelte';
  import { chipPressed, LAYER_CHIPS, type ChipId } from './layer-chips.ts';
  import type { GameSession } from './session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  // svelte-ignore state_referenced_locally
  const { overlays } = session;

  const pressed = (chip: (typeof LAYER_CHIPS)[number]): boolean =>
    chip.id === 'heat' ? session.heat : chipPressed(chip, (id) => overlays.isVisible(id));

  function toggle(chip: (typeof LAYER_CHIPS)[number]): void {
    if (chip.id === 'heat') {
      session.heat = !session.heat;
      return;
    }
    const on = !pressed(chip);
    for (const id of chip.overlays) overlays.setVisible(id, on);
  }

  const failed = $derived(
    LAYER_CHIPS.some((chip) =>
      chip.overlays.some((id) => overlays.isVisible(id) && overlays.status[id] === 'error'),
    ),
  );
  const loading = $derived(
    LAYER_CHIPS.some((chip) =>
      chip.overlays.some((id) => overlays.isVisible(id) && overlays.status[id] === 'loading'),
    ),
  );
  const label = (id: ChipId) => t(`layers.chips.${id}` as const);
</script>

<section class="bar" aria-label={t('layers.title')}>
  <div class="chips">
    {#each LAYER_CHIPS as chip (chip.id)}
      <Chip
        label={label(chip.id)}
        pressed={pressed(chip)}
        ontoggle={() => {
          toggle(chip);
        }}
      />
    {/each}
  </div>
  <p class="status" aria-live="polite">
    {#if failed}
      <span class="error">{t('layers.error')}</span>
    {:else if loading}
      {t('layers.loading')}
    {/if}
  </p>
  <ul class="legend" aria-label={t('layers.legend.title')}>
    {#if session.demand.status === 'unavailable'}
      <li><span class="dot unknown" aria-hidden="true"></span>{t('layers.legend.unavailable')}</li>
    {:else}
      <li><span class="dot train" aria-hidden="true"></span>{t('layers.legend.train')}</li>
      <li><span class="dot car" aria-hidden="true"></span>{t('layers.legend.car')}</li>
    {/if}
    <li>{t('layers.legend.size')}</li>
  </ul>
</section>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    padding: var(--space-2) var(--space-3);
    background: var(--surface);
    border-top: 1px solid var(--border);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .status {
    margin: 0;
    font-size: 0.8rem;
    color: var(--text-muted);
  }
  .error {
    color: var(--signal);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin: 0 0 0 auto;
    padding: 0;
    list-style: none;
    font-size: 0.8rem;
    color: var(--text-muted);
  }
  .legend li {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .dot {
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
  }
  .train {
    background: var(--rail);
  }
  .unknown {
    background: #8a8f98;
  }
  .car {
    background: var(--car);
  }
</style>
