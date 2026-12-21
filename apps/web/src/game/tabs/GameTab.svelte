<script lang="ts">
  import { createSave, parseSave, SaveError, serializeSave } from '@trains/shared';
  import { t } from '../../i18n/index.ts';
  import { download, fileName, networkToGeoJSON } from '../../storage/export.ts';
  import Button from '../../ui/Button.svelte';
  import Dialog from '../../ui/Dialog.svelte';
  import type { GameSession } from '../session.svelte.ts';

  let { session }: { session: GameSession } = $props();
  const store = $derived(session.editor);
  const persistence = $derived(session.persistence);

  let input: HTMLInputElement | undefined = $state();
  let confirming = $state(false);
  let message = $state<{ text: string; error: boolean } | null>(null);

  function exportSave(): void {
    const save = createSave(store.name, store.network);
    download(fileName(save.name, 'json'), serializeSave(save), 'application/json');
  }

  function exportGeoJSON(): void {
    download(
      fileName(store.name, 'geojson'),
      `${JSON.stringify(networkToGeoJSON(store.network))}\n`,
      'application/geo+json',
    );
  }

  async function importFile(file: File): Promise<void> {
    try {
      const save = parseSave(await file.text());
      store.load(save.network, save.name);
      persistence.changed();
      message = { text: t('game.imported', { name: save.name }), error: false };
    } catch (error) {
      const reason = error instanceof SaveError ? error.message : String(error);
      message = { text: t('game.importError', { reason }), error: true };
    }
  }

  function newGame(): void {
    confirming = false;
    persistence.reset();
    message = null;
  }
</script>

<section class="game" aria-label={t('game.panel')}>
  <input
    class="name"
    type="text"
    maxlength="120"
    aria-label={t('game.name')}
    value={store.name}
    onchange={(event) => {
      store.name = event.currentTarget.value.trim() || 'Mon réseau';
      persistence.changed();
    }}
    onkeydown={(event) => {
      // Entrée valide et rend la main à la carte et à ses raccourcis.
      if (event.key === 'Enter') event.currentTarget.blur();
    }}
  />
  <p class="status" aria-live="polite">{t(`game.status.${persistence.status}`)}</p>
  <div class="actions">
    <Button onclick={() => input?.click()}>{t('game.import')}</Button>
    <Button onclick={exportSave}>{t('game.export')}</Button>
    <Button onclick={exportGeoJSON}>{t('game.geojson')}</Button>
  </div>
  <input
    bind:this={input}
    type="file"
    accept=".json,application/json"
    hidden
    onchange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) void importFile(file);
    }}
  />
  {#if message}
    <p class="message" class:error={message.error} role={message.error ? 'alert' : 'status'}>
      {message.text}
    </p>
  {/if}
  <hr />
  <div class="danger-zone">
    <Button
      variant="danger"
      onclick={() => {
        confirming = true;
      }}>{t('game.new')}</Button
    >
  </div>
  <Dialog bind:open={confirming} title={t('game.new')}>
    <p>{t('game.confirmNew')}</p>
    <div class="actions">
      <Button
        onclick={() => {
          confirming = false;
        }}>{t('game.cancel')}</Button
      >
      <Button variant="danger" onclick={newGame}>{t('game.confirmNewAction')}</Button>
    </div>
  </Dialog>
</section>

<style>
  .game {
    display: grid;
    gap: var(--space-3);
    font-size: 0.875rem;
  }
  .name {
    min-width: 0;
    font: inherit;
    font-weight: 600;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  hr {
    width: 100%;
    margin: var(--space-2) 0;
    border: 0;
    border-top: 1px solid var(--border);
  }
  .status,
  .message {
    margin: 0;
    color: var(--text-muted);
  }
  .message.error {
    color: var(--text);
    padding-left: var(--space-2);
    border-left: 3px solid var(--signal);
  }
</style>
