<script lang="ts">
  import Tooltip from './Tooltip.svelte';

  interface Props {
    label: string;
    value: string;
    tone?: 'default' | 'highlight';
    hint?: string;
  }

  let { label, value, tone = 'default', hint }: Props = $props();
</script>

{#snippet body(describedby?: string)}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="tile {tone}" tabindex={hint ? 0 : undefined} aria-describedby={describedby}>
    <span class="label">{label}</span>
    <span class="value figure">{value}</span>
  </div>
{/snippet}

{#if hint}
  <Tooltip text={hint}>
    {#snippet children(id: string)}{@render body(id)}{/snippet}
  </Tooltip>
{:else}
  {@render body()}
{/if}

<style>
  .tile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-2) var(--space-3);
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-m);
  }
  .tile.highlight {
    background: var(--signal-yellow);
    color: #13213a;
    border: var(--border-strong);
  }
  .label {
    font: 600 0.7rem var(--font-sans);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: inherit;
    opacity: 0.8;
  }
  .value {
    font: 700 1.25rem var(--font-display);
  }
  .tile:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>
