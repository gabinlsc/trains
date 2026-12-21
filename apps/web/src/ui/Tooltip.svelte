<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    text: string;
    /** Reçoit l'id de l'infobulle : à poser en `aria-describedby` sur l'élément focalisable. */
    children: Snippet<[string]>;
  }

  let { text, children }: Props = $props();
  const id = $props.id();
  let dismissed = $state(false);
</script>

<span
  class="tip"
  class:dismissed
  role="presentation"
  onpointerenter={() => (dismissed = false)}
  onfocusin={() => (dismissed = false)}
  onkeydown={(e) => {
    if (e.key === 'Escape') dismissed = true;
  }}
>
  {@render children(id)}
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
    color: var(--inverse-text);
    background: var(--inverse-bg);
    border-radius: var(--radius-s);
    visibility: hidden;
    pointer-events: none;
    z-index: 10;
  }
  .tip:hover:not(.dismissed) .bubble,
  .tip:focus-within:not(.dismissed) .bubble {
    visibility: visible;
  }
</style>
