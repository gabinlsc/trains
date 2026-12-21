<script lang="ts">
  import Dashboard from '../demand/Dashboard.svelte';
  import LinesPanel from '../editor/LinesPanel.svelte';
  import { t } from '../i18n/index.ts';
  import GamePanel from '../storage/GamePanel.svelte';
  import { icons, type IconName } from '../ui/icons.ts';
  import Tabs from '../ui/Tabs.svelte';
  import type { GameSession, PanelTab } from './session.svelte.ts';
  import BuildTab from './tabs/BuildTab.svelte';

  let { session }: { session: GameSession } = $props();
  const editor = $derived(session.editor);

  const TABS: { id: PanelTab; icon: IconName }[] = [
    { id: 'build', icon: 'construire' },
    { id: 'lines', icon: 'lignes' },
    { id: 'stations', icon: 'gares' },
    { id: 'finance', icon: 'finances' },
    { id: 'stats', icon: 'statistiques' },
    { id: 'game', icon: 'partie' },
  ];
  const items = TABS.map(({ id, icon }) => ({
    id,
    label: t(`panel.tabNames.${id}`),
    short: t(`panel.tabNames.${id}`),
    icon: icons[icon],
  }));

  // Tabs ne manipule que des chaînes ; l'onglet reste borné aux six identifiants.
  const selected = {
    get: (): string => session.tab,
    set: (id: string): void => {
      const tab = TABS.find((x) => x.id === id);
      if (tab) session.tab = tab.id;
    },
  };

  // Une ligne créée ou ouverte s'affiche aussitôt dans son onglet.
  let lastLine: string | null = null;
  $effect(() => {
    const line = editor.activeLine;
    if (line && line !== lastLine) session.openTab('lines');
    lastLine = line;
  });
</script>

<aside class="side" class:folded={!session.panelOpen} aria-label={t('panel.tabs')}>
  <div class="head">
    <div class="actions">
      <button
        type="button"
        disabled={!editor.canUndo}
        title={editor.undoLabel
          ? t('editor.undoNamed', { label: editor.undoLabel })
          : t('editor.undo')}
        aria-label={t('editor.undo')}
        onclick={() => {
          editor.undo();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7H4V2M4 7a9 9 0 1 1-1 7" /></svg>
      </button>
      <button
        type="button"
        disabled={!editor.canRedo}
        title={editor.redoLabel
          ? t('editor.redoNamed', { label: editor.redoLabel })
          : t('editor.redo')}
        aria-label={t('editor.redo')}
        onclick={() => {
          editor.redo();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 7h5V2M20 7a9 9 0 1 0 1 7" /></svg>
      </button>
      <button
        type="button"
        disabled={editor.selection.size === 0}
        title={t('editor.delete')}
        aria-label={t('editor.delete')}
        onclick={() => {
          editor.deleteSelection();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons.demolir} /></svg>
      </button>
    </div>
    <button
      type="button"
      class="fold"
      aria-expanded={session.panelOpen}
      aria-label={session.panelOpen ? t('panel.fold') : t('panel.unfold')}
      title={session.panelOpen ? t('panel.fold') : t('panel.unfold')}
      onclick={() => {
        session.panelOpen = !session.panelOpen;
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" class:flipped={!session.panelOpen}
        ><path d="M15 6l-6 6 6 6" /></svg
      >
    </button>
  </div>

  {#if session.panelOpen}
    {#if editor.error}
      <p class="error" role="alert">{editor.error}</p>
    {/if}
    <div class="body">
      <Tabs label={t('panel.tabs')} {items} bind:selected={selected.get, selected.set}>
        {#snippet panel(id)}
          <div class="content" class:host={id !== 'build'}>
            {#if id === 'build'}
              <BuildTab {session} />
            {:else if id === 'lines'}
              <LinesPanel store={editor} demand={session.demand} />
            {:else if id === 'stats'}
              <Dashboard
                store={editor}
                demand={session.demand}
                bind:heat={session.heat}
                onclose={() => {
                  session.tab = 'build';
                }}
              />
            {:else if id === 'game'}
              <GamePanel store={editor} persistence={session.persistence} />
            {:else}
              <p class="soon">{t('panel.soon')}</p>
            {/if}
          </div>
        {/snippet}
      </Tabs>
    </div>
  {/if}
</aside>

<style>
  .side {
    display: flex;
    flex-direction: column;
    width: min(23rem, 38vw);
    height: 100%;
    min-height: 0;
    border-right: var(--border-strong);
    background: var(--surface);
    color: var(--text);
  }
  .side.folded {
    width: auto;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--border);
  }
  .folded .actions {
    display: none;
  }
  .actions {
    display: flex;
    gap: var(--space-1);
  }
  .head button {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    padding: 0;
    border: 0;
    border-radius: var(--radius-s);
    background: none;
    color: var(--text);
    cursor: pointer;
  }
  .head button:hover:not(:disabled) {
    background: var(--bg);
  }
  .head button:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .head button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  svg {
    width: 1.25rem;
    height: 1.25rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .flipped {
    transform: scaleX(-1);
  }
  .error {
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-left: 4px solid var(--signal);
    font-size: 0.875rem;
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .content {
    padding: var(--space-3);
  }
  .soon {
    margin: 0;
    color: var(--text-muted);
  }

  /* Les panneaux d'origine, conçus en surimpression, se posent ici dans le flux. */
  .host :global(.lines),
  .host :global(.dashboard),
  .host :global(.game) {
    position: static;
    inset: auto;
    width: auto;
    max-width: none;
    max-height: none;
    transform: none;
    border: 0;
    box-shadow: none;
    padding: 0;
    overflow: visible;
  }
</style>
