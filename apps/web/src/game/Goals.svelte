<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { t } from '../i18n/index.ts';
  import Button from '../ui/Button.svelte';
  import Panel from '../ui/Panel.svelte';
  import ProgressBar from '../ui/ProgressBar.svelte';
  import type { GameSession, PanelTab } from './session.svelte.ts';
  import { loadTutorial, saveTutorial, TUTORIAL_STEPS, type TutorialStepId } from './tutorial.ts';

  let { session }: { session: GameSession } = $props();

  const saved = loadTutorial();
  const done = new SvelteSet<TutorialStepId>(saved.done);
  const visited = new SvelteSet<PanelTab>();

  $effect(() => {
    visited.add(session.tab);
  });

  const demand = $derived(session.demand.status === 'unavailable' ? null : session.demand.result);
  const rows = $derived(
    TUTORIAL_STEPS.map((step) => ({
      step,
      value: step.progress({ network: session.snapshot.network, demand, visitedTabs: visited }),
    })),
  );

  // Une étape faite le reste, même si le réseau change ensuite.
  $effect(() => {
    const before = done.size;
    for (const { step, value } of rows) if (value >= step.target) done.add(step.id);
    if (done.size > before) saveTutorial({ done, hidden: false });
  });

  const doneCount = $derived(done.size);
  const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  function detail(id: TutorialStepId, value: number, target: number): string | null {
    const shown = Math.min(value, target);
    switch (id) {
      case 'track5km':
        return t('goals.km', { value: decimal.format(shown), target });
      case 'twoStations':
        return t('goals.stations', { value: integer.format(shown), target });
      case 'trips1000':
        return t('goals.trips', { value: integer.format(shown), target: integer.format(target) });
      default:
        return null;
    }
  }

  function hide(): void {
    saveTutorial({ done, hidden: true });
    session.goalsOpen = false;
    session.goalsAvailable = false;
  }
</script>

<Panel label={t('goals.title')} class="goals-panel">
  <div class="inner">
    <h2>{t('goals.title')}</h2>
    <p class="count">{t('goals.count', { done: doneCount, total: TUTORIAL_STEPS.length })}</p>
    <ProgressBar
      value={doneCount / TUTORIAL_STEPS.length}
      label={t('goals.progress', { done: doneCount, total: TUTORIAL_STEPS.length })}
    />
    <ul>
      {#each rows as { step, value } (step.id)}
        {@const isDone = done.has(step.id)}
        <li class:done={isDone}>
          <span class="box" aria-hidden="true">{isDone ? '✓' : ''}</span>
          <span class="text">
            <span class="label">{t(step.label)}</span>
            {#if !isDone}
              {@const text = detail(step.id, value, step.target)}
              {#if text}<span class="num">{text}</span>{/if}
            {/if}
          </span>
        </li>
      {/each}
    </ul>
    {#if session.narrow}
      <Button
        variant="ghost"
        onclick={() => {
          session.goalsOpen = false;
        }}>{t('goals.close')}</Button
      >
    {/if}
    <Button variant="ghost" onclick={hide}>{t('goals.hide')}</Button>
  </div>
</Panel>

<style>
  .inner {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
    width: 15rem;
  }
  h2 {
    margin: 0;
    font: 700 1.1rem var(--font-display);
  }
  .count {
    margin: 0;
    font: 600 0.85rem var(--font-mono);
    color: var(--text-muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-2);
  }
  li {
    display: flex;
    gap: var(--space-2);
    align-items: flex-start;
  }
  .box {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border: var(--border-strong);
    border-radius: var(--radius-s, 4px);
    font-size: 0.8rem;
    font-weight: 700;
  }
  .done .box {
    background: var(--signal-yellow);
  }
  .done .label {
    text-decoration: line-through;
    color: var(--text-muted);
  }
  .text {
    display: grid;
  }
  .num {
    font: 500 0.8rem var(--font-mono);
    color: var(--text-muted);
  }
</style>
