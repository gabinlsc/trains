<script lang="ts">
  import { t, type MessageKey } from '../i18n/index.ts';
  import Dialog from '../ui/Dialog.svelte';

  let { open = $bindable() }: { open: boolean } = $props();

  const rows: { keys: string; label: MessageKey }[] = [
    { keys: '1 / T', label: 'shortcuts.rows.draw' },
    { keys: '2', label: 'shortcuts.rows.station' },
    { keys: '3', label: 'shortcuts.rows.junction' },
    { keys: 'L', label: 'shortcuts.rows.line' },
    { keys: 'S / V', label: 'shortcuts.rows.select' },
    { keys: 'D', label: 'shortcuts.rows.delete' },
    { keys: 'B', label: 'shortcuts.rows.stats' },
    { keys: 'Ctrl+Z', label: 'shortcuts.rows.undo' },
    { keys: 'Ctrl+Maj+Z / Ctrl+Y', label: 'shortcuts.rows.redo' },
    { keys: 'Entrée', label: 'shortcuts.rows.finish' },
    { keys: 'Échap', label: 'shortcuts.rows.cancel' },
    { keys: 'Retour arrière', label: 'shortcuts.rows.back' },
    { keys: 'Suppr', label: 'shortcuts.rows.remove' },
    { keys: '?', label: 'shortcuts.rows.help' },
  ];
</script>

<Dialog bind:open title={t('shortcuts.title')}>
  <dl>
    {#each rows as row (row.keys)}
      <dt><kbd>{row.keys}</kbd></dt>
      <dd>{t(row.label)}</dd>
    {/each}
  </dl>
</Dialog>

<style>
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-4);
    margin: 0;
    font-size: 0.9rem;
  }
  dt {
    white-space: nowrap;
  }
  dd {
    margin: 0;
  }
  kbd {
    padding: 0.1rem 0.4rem;
    font: 600 0.8rem var(--font-mono);
    background: var(--land);
    color: var(--text);
    border: var(--border-strong);
    border-radius: var(--radius-s);
  }
</style>
