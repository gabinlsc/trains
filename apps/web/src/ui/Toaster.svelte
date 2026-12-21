<script lang="ts">
  import { t } from '../i18n/index.ts';
  import { toasts } from './toasts.svelte.ts';
</script>

<div class="toaster" role="status" aria-live="polite" aria-label={t('ui.notifications')}>
  {#each toasts.items as toast (toast.id)}
    <div class="toast {toast.kind}">
      <span>{toast.text}</span>
      <button
        type="button"
        aria-label={t('ui.dismiss')}
        onclick={() => {
          toasts.dismiss(toast.id);
        }}
      >
        ×
      </button>
    </div>
  {/each}
</div>

<style>
  .toaster {
    position: fixed;
    right: var(--space-4);
    bottom: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    z-index: 50;
  }
  .toast {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    max-width: 22rem;
    padding: var(--space-2) var(--space-3);
    font: 500 0.85rem var(--font-sans);
    color: var(--text);
    background: var(--surface);
    border: var(--border-strong);
    border-left: 6px solid var(--rail);
    border-radius: var(--radius-m);
    box-shadow: var(--shadow-block);
  }
  .toast.error {
    border-left-color: var(--signal);
  }
  button {
    min-width: 2rem;
    min-height: 2rem;
    font-size: 1.2rem;
    color: var(--text);
    background: none;
    border: 0;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
</style>
