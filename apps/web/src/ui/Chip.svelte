<script lang="ts">
  interface Props {
    label: string;
    pressed: boolean;
    ontoggle: () => void;
    swatch?: string;
    dashed?: boolean;
  }

  let { label, pressed, ontoggle, swatch, dashed = false }: Props = $props();
</script>

<button type="button" class="chip" aria-pressed={pressed} onclick={ontoggle}>
  {#if swatch}
    <span class="swatch" class:dashed style:--swatch={swatch} aria-hidden="true"></span>
  {/if}
  {label}
</button>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2rem;
    padding: 0 var(--space-3);
    font: 600 0.8rem var(--font-sans);
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 999px;
    cursor: pointer;
  }
  .chip[aria-pressed='true'] {
    border: var(--border-strong);
    background: var(--land);
  }
  .chip[aria-pressed='false'] {
    color: var(--text-muted);
  }
  .chip:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .swatch {
    width: 1.1rem;
    height: 0;
    border-top: 4px solid var(--swatch);
  }
  .swatch.dashed {
    border-top-style: dashed;
  }
</style>
