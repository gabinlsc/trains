<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n/index.ts';

  interface Props {
    open: boolean;
    title: string;
    children: Snippet;
  }

  let { open = $bindable(), title, children }: Props = $props();
  let el: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  });
</script>

<dialog bind:this={el} aria-label={title} onclose={() => (open = false)}>
  <header>
    <h2>{title}</h2>
    <button type="button" onclick={() => (open = false)}>{t('ui.close')}</button>
  </header>
  {@render children()}
</dialog>

<style>
  dialog {
    max-width: min(32rem, 92vw);
    padding: var(--space-4);
    color: var(--text);
    background: var(--surface);
    border: var(--border-strong);
    border-radius: var(--radius-l);
    box-shadow: var(--shadow-block);
  }
  dialog::backdrop {
    background: rgb(19 33 58 / 55%);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    margin-bottom: var(--space-3);
  }
  h2 {
    margin: 0;
    font: 700 1.2rem var(--font-display);
  }
  button {
    min-height: 2rem;
    padding: 0 var(--space-3);
    font: 600 0.85rem var(--font-sans);
    color: var(--text);
    background: var(--surface);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    cursor: pointer;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>
