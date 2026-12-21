<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    pressed?: boolean;
    disabled?: boolean;
    label?: string;
    onclick?: () => void;
    children: Snippet;
  }

  let {
    variant = 'secondary',
    pressed,
    disabled = false,
    label,
    onclick,
    children,
  }: Props = $props();
</script>

<button
  type="button"
  class="btn {variant}"
  aria-pressed={pressed}
  aria-label={label}
  {disabled}
  {onclick}
>
  {@render children()}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.5rem;
    padding: 0 var(--space-4);
    font: 600 0.9rem var(--font-sans);
    color: var(--text);
    background: var(--surface);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    cursor: pointer;
  }
  .btn:hover:not(:disabled) {
    box-shadow: 2px 2px 0 var(--text);
  }
  .btn:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .primary {
    background: var(--signal-yellow);
    color: #13213a;
  }
  .danger {
    background: var(--signal);
    color: #ffffff;
    border-color: var(--signal);
  }
  .ghost {
    background: transparent;
    border-color: transparent;
  }
  .btn[aria-pressed='true'] {
    background: var(--inverse-bg);
    color: var(--inverse-text);
  }
</style>
