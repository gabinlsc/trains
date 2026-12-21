<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { t } from '../i18n/index.ts';
  import MapView from '../map/MapView.svelte';
  import LayersBar from './LayersBar.svelte';
  import Hud from './Hud.svelte';
  import Goals from './Goals.svelte';
  import SidePanel from './SidePanel.svelte';
  import Toaster from '../ui/Toaster.svelte';
  import { toasts } from '../ui/toasts.svelte.ts';
  import type { SaveStatus } from '../storage/persistence.svelte.ts';
  import { saveNotice } from './notices.ts';
  import type { GameSession } from './session.svelte.ts';

  let { session }: { session: GameSession } = $props();

  const narrowQuery = new MediaQuery('max-width: 1279px');
  const smallQuery = new MediaQuery('max-width: 767px');
  $effect(() => {
    session.narrow = narrowQuery.current;
    session.small = smallQuery.current;
  });
  // Sous 768 px, aucun outil de tracé ne reste actif.
  $effect(() => {
    if (session.small && session.editor.tool !== 'select') session.editor.setTool('select');
  });
  // Sous 768 px, consultation seule : le réseau ne se modifie plus.
  $effect(() => {
    session.editor.readOnly = session.small;
  });

  // Un refus d'édition s'affiche en notification, quel que soit l'onglet ou l'état du panneau.
  let lastErrorSeq = 0;
  $effect(() => {
    const seq = session.editor.errorSeq;
    const message = session.editor.error;
    if (seq === lastErrorSeq) return;
    lastErrorSeq = seq;
    if (message) toasts.push(message, 'error', 8000);
  });

  // Erreur de sauvegarde ou stockage indisponible : une notification par transition.
  let lastSave: SaveStatus = 'idle';
  $effect(() => {
    const status = session.persistence.status;
    const notice = saveNotice(lastSave, status);
    lastSave = status;
    if (notice) toasts.push(t(`game.status.${notice}`), 'error', 8000);
  });

  // Une sélection faite sur la carte doit se voir : l'inspecteur est dans l'onglet Construire.
  let lastSelection = '';
  $effect(() => {
    const key = [...session.editor.selection].join(',');
    if (key === lastSelection) return;
    lastSelection = key;
    if (!key) return;
    untrack(() => {
      if (!session.small) session.revealEditor();
    });
  });

  // Instantané du réseau : suit chaque modification, sauf pendant un glisser.
  $effect(() => {
    const network = session.editor.network;
    const moving = session.editor.moving;
    untrack(() => {
      session.snapshot.sync(network, moving);
    });
  });

  // Avance l'horloge à chaque image ; rien ne tourne onglet masqué.
  onMount(() => {
    let frame = 0;
    let last = 0;
    const tick = (now: number): void => {
      if (document.hidden) {
        last = 0;
      } else {
        if (last > 0) session.clock.advance(now - last);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  });
</script>

<div class="screen">
  <Toaster />
  <Hud {session} />
  <div class="body" class:narrow={session.narrow} class:small={session.small}>
    {#if !session.narrow || session.panelOpen}
      <div class="slot panel" class:drawer={session.narrow} data-slot="panel">
        <SidePanel {session} />
      </div>
    {/if}
    <main class="stage">
      <h1 class="visually-hidden">{t('map.title')}</h1>
      <MapView {session} />
    </main>
    {#if session.goalsOpen}
      <aside class="slot goals" class:drawer={session.narrow} data-slot="goals">
        <Goals {session} />
      </aside>
    {/if}
    <div class="slot layers" data-slot="layers"><LayersBar {session} /></div>
    {#if session.narrow && !session.panelOpen}
      <button
        type="button"
        class="opener left"
        onclick={() => {
          session.panelOpen = true;
        }}>{t('panel.open')}</button
      >
    {/if}
    {#if session.goalsAvailable && !session.goalsOpen}
      <button
        type="button"
        class="opener right"
        onclick={() => {
          session.goalsOpen = true;
        }}>{t('goals.toggle')}</button
      >
    {/if}
  </div>
</div>

<style>
  .screen {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    height: 100vh;
    height: 100dvh;
  }
  .body {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas:
      'panel map goals'
      'layers layers layers';
    min-height: 0;
    position: relative;
  }
  .body.narrow {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'map'
      'layers';
  }
  /* Volets superposés à la carte, fermés par défaut. */
  .drawer {
    position: absolute;
    z-index: 5;
    top: 0;
    bottom: 0;
    min-height: 0;
    max-width: 100%;
  }
  .panel.drawer {
    left: 0;
  }
  .panel.drawer :global(.side) {
    width: min(23rem, 90vw);
    box-shadow: var(--shadow-block);
  }
  .goals.drawer {
    right: 0;
    overflow: auto;
  }
  /* Sous 768 px, le panneau devient un tiroir bas. */
  .small .panel.drawer {
    top: auto;
    right: 0;
    height: 60%;
  }
  .small .panel.drawer :global(.side) {
    width: 100%;
    border-right: 0;
    border-top: var(--border-strong);
  }
  .opener {
    position: absolute;
    z-index: 4;
    top: var(--space-2);
    min-height: 2.25rem;
    padding: 0 var(--space-3);
    border: var(--border-strong);
    border-radius: var(--radius-m);
    background: var(--surface);
    color: var(--text);
    font: 600 0.85rem var(--font-sans);
    cursor: pointer;
  }
  .opener.left {
    left: var(--space-2);
  }
  /* À droite, à gauche des contrôles de zoom : le panneau ne le recouvre jamais. */
  .opener.right {
    right: 3.25rem;
  }
  .opener:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .panel {
    grid-area: panel;
  }
  .goals {
    grid-area: goals;
  }
  .layers {
    grid-area: layers;
  }
  .stage {
    grid-area: map;
    position: relative;
    min-height: 0;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
