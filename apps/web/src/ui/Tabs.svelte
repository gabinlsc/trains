<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Item {
    id: string;
    label: string;
    short: string;
    icon: string;
  }
  interface Props {
    label: string;
    items: Item[];
    selected: string;
    panel: Snippet<[string]>;
  }

  let { label, items, selected = $bindable(), panel }: Props = $props();
  const uid = $props.id();
  let list: HTMLElement | undefined = $state();

  function onkeydown(e: KeyboardEvent): void {
    const i = items.findIndex((x) => x.id === selected);
    let next = i;
    if (e.key === 'ArrowRight') next = (i + 1) % items.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    const target = items[next];
    if (!target) return;
    selected = target.id;
    queueMicrotask(() => list?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  }
</script>

<div class="tabs">
  <div class="list" role="tablist" aria-label={label} bind:this={list}>
    {#each items as item (item.id)}
      <button
        type="button"
        role="tab"
        id="{uid}-tab-{item.id}"
        aria-selected={selected === item.id}
        aria-controls="{uid}-panel-{item.id}"
        tabindex={selected === item.id ? 0 : -1}
        aria-label={item.label}
        title={item.label}
        onclick={() => (selected = item.id)}
        {onkeydown}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
          <path d={item.icon} />
        </svg>
        <span>{item.short}</span>
      </button>
    {/each}
  </div>
  {#each items as item (item.id)}
    <div
      role="tabpanel"
      id="{uid}-panel-{item.id}"
      aria-labelledby="{uid}-tab-{item.id}"
      hidden={selected !== item.id}
    >
      {#if selected === item.id}
        {@render panel(item.id)}
      {/if}
    </div>
  {/each}
</div>

<style>
  .list {
    display: flex;
    border-bottom: var(--border-strong);
  }
  button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: var(--space-2) var(--space-1);
    font: 600 0.7rem var(--font-sans);
    color: var(--text-muted);
    background: transparent;
    border: 0;
    border-bottom: 4px solid transparent;
    cursor: pointer;
  }
  button[aria-selected='true'] {
    color: var(--text);
    border-bottom-color: var(--signal-yellow);
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
