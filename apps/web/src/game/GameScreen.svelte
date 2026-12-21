<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from '../i18n/index.ts';
  import MapView from '../map/MapView.svelte';
  import LayersBar from './LayersBar.svelte';
  import Hud from './Hud.svelte';
  import Goals from './Goals.svelte';
  import SidePanel from './SidePanel.svelte';
  import type { GameSession } from './session.svelte.ts';

  let { session }: { session: GameSession } = $props();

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
  <Hud {session} />
  <div class="body">
    <div class="slot panel" data-slot="panel">
      <SidePanel {session} />
    </div>
    <main class="stage">
      <h1 class="visually-hidden">{t('map.title')}</h1>
      <MapView {session} />
    </main>
    {#if session.goalsOpen}
      <aside class="slot goals" data-slot="goals"><Goals {session} /></aside>
    {/if}
    <div class="slot layers" data-slot="layers"><LayersBar {session} /></div>
  </div>
</div>

<style>
  .screen {
    display: grid;
    grid-template-rows: 60px minmax(0, 1fr);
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
