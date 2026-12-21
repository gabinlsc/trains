<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    text: string;
    children: Snippet;
  }

  let { text, children }: Props = $props();
  const id = $props.id();
</script>

<span class="tip" aria-describedby={id}>
  {@render children()}
  <span class="bubble" role="tooltip" {id}>{text}</span>
</span>

<style>
  .tip {
    position: relative;
    display: inline-block;
  }
  .bubble {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 6px);
    transform: translateX(-50%);
    width: max-content;
    max-width: 16rem;
    padding: var(--space-1) var(--space-2);
    font: 500 0.75rem var(--font-sans);
    color: var(--paper);
    background: var(--ink);
    border-radius: var(--radius-s);
    visibility: hidden;
    pointer-events: none;
    z-index: 10;
  }
  .tip:hover .bubble,
  .tip:focus-within .bubble {
    visibility: visible;
  }
</style>
