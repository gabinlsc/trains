<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    children: Snippet;
    class?: string;
  }

  let { label, children, class: className = '' }: Props = $props();
</script>

<section class="panel {className}" aria-label={label}>
  {@render children()}
</section>

<style>
  .panel {
    background: var(--surface);
    color: var(--text);
    border: var(--border-strong);
    border-radius: var(--radius-l);
    box-shadow: var(--shadow-block);
  }
</style>
