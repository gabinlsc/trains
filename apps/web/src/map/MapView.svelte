<script lang="ts">
  import 'maplibre-gl/dist/maplibre-gl.css';
  import {
    addProtocol,
    AttributionControl,
    Map as MapLibreMap,
    NavigationControl,
    ScaleControl,
    setWorkerUrl,
    type ErrorEvent as MapErrorEvent,
    type MapSourceDataEvent,
  } from 'maplibre-gl';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
  import { Protocol } from 'pmtiles';
  import { onDestroy, onMount, untrack } from 'svelte';
  import { trainsAt } from '@trains/engine';
  import type { GameSession } from '../game/session.svelte.ts';
  import { trainFeatures, trainServices } from '../game/trains.ts';
  import { shortcutAction } from '../game/shortcuts.ts';
  import { t } from '../i18n/index.ts';
  import { theme } from '../lib/theme.svelte.ts';
  import { EditorController } from '../editor/controller.ts';
  import type { SnapTarget } from '../editor/snap.ts';
  import ProfileDrawer from '../editor/ProfileDrawer.svelte';
  import ShortcutsHelp from '../game/ShortcutsHelp.svelte';
  import { loadDataFile, type Table } from './layers/data.ts';
  import { DATA_ATTRIBUTIONS } from './layers/catalog.ts';
  import { demandBubbles } from './layers/demand-bubbles.ts';
  import { BASEMAP_ATTRIBUTION, BASEMAP_SOURCE, buildStyle } from './style.ts';
  import { FRANCE_BOUNDS, MAX_BOUNDS, MAX_ZOOM, MIN_ZOOM } from './view.ts';

  let container: HTMLDivElement;
  let map: MapLibreMap | null = null;
  let basemapError = $state(false);
  let webglError = $state(false);
  let appliedTheme = theme.effective;
  let { session }: { session: GameSession } = $props();
  // La session vit autant que la page : ses références ne changent pas.
  // svelte-ignore state_referenced_locally
  const { editor, demand, overlays, persistence } = session;
  let controller: EditorController | null = null;
  let stationsRequested = false;

  /** Gares réelles proposées à l'aimantation, chargées au premier tracé. */
  async function loadSnapStations(): Promise<void> {
    if (stationsRequested || !controller) return;
    stationsRequested = true;
    try {
      const table = await loadDataFile<Table>('gares.json');
      const f = Object.fromEntries(table.fields.map((name, i) => [name, i]));
      controller.stations = table.rows.map((row): SnapTarget => ({
        kind: 'station',
        uic: String(row[f.uic as number]),
        label: String(row[f.nom as number]),
        position: [row[f.lng as number] as number, row[f.lat as number] as number],
      }));
    } catch {
      // Sans données de gares, l'aimantation se limite au réseau du joueur.
      stationsRequested = false;
    }
  }

  /** Rafraîchissement des trains avec mouvement réduit (ms réelles). */
  const REDUCED_MOTION_REFRESH_MS = 5000;

  let helpOpen = $state(false);

  /** Champs où l'on saisit du texte ; une case à cocher garde le focus sans rien saisir. */
  const TYPING =
    'textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="button"])';

  /** Raccourcis clavier de l'éditeur ; inactifs pendant la saisie dans un champ. */
  function onKeydown(event: KeyboardEvent): void {
    // Sous une boîte de dialogue modale, le clavier lui appartient (Échap compris).
    if (document.querySelector('dialog[open]')) return;
    const target = event.target instanceof Element ? event.target : null;
    const action = shortcutAction(
      {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        typing: Boolean(target?.closest(TYPING)),
      },
      {
        tool: editor.tool,
        drafting: controller?.drafting ?? false,
        lineDraftLength: editor.lineDraft.length,
        hasSelection: editor.selection.size > 0,
      },
    );
    if (!action) return;
    // Sous 768 px la carte se consulte seulement : aucun outil de tracé.
    if (session.small && action.kind === 'tool' && action.tool !== 'select') return;
    switch (action.kind) {
      case 'undo':
        event.preventDefault();
        editor.undo();
        break;
      case 'redo':
        event.preventDefault();
        editor.redo();
        break;
      case 'tool':
        // Le brouillon n'est abandonné que si l'outil change (T en plein tracé le garde).
        if (action.tool !== editor.tool) controller?.cancel();
        editor.setTool(action.tool);
        // La palette d'outils et l'inspecteur sont dans l'onglet Construire.
        session.revealEditor();
        break;
      case 'tab':
        session.openTab(action.tab);
        break;
      case 'finish':
        if (editor.tool === 'line') editor.finishLine();
        else controller?.finish();
        break;
      case 'cancel':
        if (editor.tool !== 'select' && editor.tool !== 'draw') editor.setTool('select');
        else if (controller?.drafting) controller.cancel();
        else editor.clearSelection();
        break;
      case 'back':
        event.preventDefault();
        if (editor.tool === 'line') editor.removeLastStop();
        else controller?.undoPoint();
        break;
      case 'delete':
        event.preventDefault();
        editor.deleteSelection();
        break;
      case 'help':
        helpOpen = true;
        break;
    }
  }

  // Le worker est émis par Vite comme fichier à part (même origine, compatible
  // avec la CSP « worker-src 'self' ») ; MapLibre ne le trouve pas seul une
  // fois le module regroupé.
  setWorkerUrl(workerUrl);

  // Le protocole est global à MapLibre : on ne l'enregistre qu'une fois.
  const globalKey = '__rdfPmtilesProtocol';
  const registry = globalThis as unknown as Record<string, Protocol | undefined>;
  if (!registry[globalKey]) {
    const protocol = new Protocol();
    addProtocol('pmtiles', protocol.tile);
    registry[globalKey] = protocol;
  }

  onMount(() => {
    try {
      map = new MapLibreMap({
        container,
        style: buildStyle(appliedTheme, location.origin),
        bounds: FRANCE_BOUNDS,
        maxBounds: MAX_BOUNDS,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        // Respecte prefers-reduced-motion.
        fadeDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
      });
    } catch {
      webglError = true;
      return;
    }
    map.touchZoomRotate.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');
    // Attributions toujours visibles : licences ODbL et Licence Ouverte.
    map.addControl(
      new AttributionControl({
        compact: false,
        customAttribution: [BASEMAP_ATTRIBUTION, ...DATA_ATTRIBUTIONS],
      }),
      'bottom-right',
    );

    session.registerFocus((position) => {
      map?.flyTo({
        center: position,
        zoom: Math.max(map.getZoom(), 11),
        essential: false,
      });
    });
    overlays.attach(map, appliedTheme);
    demand.preload();
    controller = new EditorController(map, editor, appliedTheme);

    map.on('error', (event: MapErrorEvent & { sourceId?: string }) => {
      const sourceId = (event as { sourceId?: string }).sourceId;
      if (sourceId === BASEMAP_SOURCE || /pmtiles|france\.pmtiles/.test(event.error.message)) {
        basemapError = true;
      }
    });
    map.on('sourcedata', (event: MapSourceDataEvent) => {
      if (event.sourceId === BASEMAP_SOURCE && event.isSourceLoaded) basemapError = false;
    });
  });

  // Changement de thème : nouveau style, la caméra est conservée.
  $effect(() => {
    const next = theme.effective;
    if (!map || next === appliedTheme) return;
    appliedTheme = next;
    overlays.setTheme(next);
    controller?.setTheme(next);
    map.setStyle(buildStyle(next, location.origin));
  });

  // Toute modification du réseau ou de la sélection redessine la carte.
  $effect(() => {
    controller?.render(editor.network, [...editor.selection]);
  });

  $effect(() => {
    controller?.renderLineDraft(editor.lineDraft);
  });

  // Trains : services recalculés au changement du réseau seulement ; à chaque
  // pas, positions à l'heure du jeu. Au plus 10 mises à jour par seconde, aucune
  // en pause ni onglet masqué ; avec mouvement réduit, pas d'animation : les
  // positions se rafraîchissent d'un bloc toutes les 5 secondes.
  /** Positions courantes des trains (attribut `data-trains`, lu par les tests E2E). */
  let trainsSignature = $state('');
  const trainServicesNow = $derived(trainServices(session.snapshot.network));
  $effect(() => {
    const services = trainServicesNow;
    const network = session.snapshot.network;
    const clock = session.clock;
    const push = (): void => {
      const data = trainFeatures(network, services, trainsAt(services, clock.minuteOfDay));
      controller?.setTrains(data);
      // La signature ne sert qu'aux tests E2E, qui posent ce drapeau avant le chargement.
      if ((window as unknown as { __E2E__?: boolean }).__E2E__) {
        trainsSignature = data.features.map((f) => f.geometry.coordinates.join(',')).join(';');
      }
    };
    untrack(push);
    if (clock.speed === 'pause') return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(
      () => {
        if (!document.hidden) push();
      },
      reduced ? REDUCED_MOTION_REFRESH_MS : 100,
    );
    return () => {
      clearInterval(timer);
    };
  });

  // Carte de chaleur : montées par gare, rapportées à la gare la plus chargée.
  $effect(() => {
    const result = demand.result;
    if (!session.heat || !result) {
      controller?.setHeat(null);
      return;
    }
    const max = Math.max(1, ...Object.values(result.boardings));
    controller?.setHeat(
      Object.entries(result.boardings).flatMap(([id, value]) => {
        const node = editor.network.nodes[id];
        return node ? [{ position: node.position, weight: value / max }] : [];
      }),
    );
  });

  // Bulles de demande : la source est mise à jour à chaque nouveau résultat, jamais
  // recréée. Dépend des parts et du seul passage à (ou depuis) « indisponible », pas
  // de chaque changement d'état du calcul.
  const demandUnavailable = $derived(demand.status === 'unavailable');
  const zoneShares = $derived(demand.result?.zoneShares ?? null);
  $effect(() => {
    const table = demand.zonesTable;
    if (!table) return;
    overlays.setData(
      'demand',
      demandBubbles(table, demandUnavailable ? 'unavailable' : zoneShares),
    );
  });

  // La demande suit chaque modification du réseau (calcul différé, en worker).
  $effect(() => {
    demand.update(editor.network);
  });

  // Sauvegarde locale différée après chaque changement du réseau ou du nom.
  $effect(() => {
    persistence.changed(editor.network, editor.name);
  });

  $effect(() => {
    if (editor.tool === 'draw') void loadSnapStations();
    else controller?.cancel();
  });

  onDestroy(() => {
    session.registerFocus(null);
    map?.remove();
    map = null;
  });
</script>

<svelte:window
  onkeydown={onKeydown}
  onpagehide={() => {
    persistence.schedule.flush();
  }}
/>

<div class="map-wrap">
  <div
    class="map"
    bind:this={container}
    role="region"
    aria-label={t('map.label')}
    data-trains={trainsSignature}
  ></div>
  <ShortcutsHelp bind:open={helpOpen} />
  {#if !webglError}
    <ProfileDrawer store={editor} bind:open={session.profileOpen} />
  {/if}
  {#if basemapError}
    <p class="banner" role="status">{t('map.basemapUnavailable')}</p>
  {/if}
  {#if webglError}
    <p class="banner error" role="alert">{t('map.webglUnavailable')}</p>
  {/if}
</div>

<style>
  .map-wrap {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .map {
    position: absolute;
    inset: 0;
    background: var(--bg);
  }

  .banner {
    position: absolute;
    top: var(--space-4);
    left: 50%;
    transform: translateX(-50%);
    max-width: min(36rem, calc(100% - 2 * var(--space-4)));
    margin: 0;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--border);
    border-left: 4px solid var(--line-c);
    border-radius: var(--radius-m);
    background: var(--surface);
    color: var(--text);
    font-size: 0.9375rem;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.12);
  }

  .banner.error {
    border-left-color: var(--signal);
  }

  /* Contrôles MapLibre accordés au thème de l'application. */
  .map-wrap :global(.maplibregl-ctrl-group) {
    background: var(--surface);
    border: 1px solid var(--border);
  }

  .map-wrap :global(.maplibregl-ctrl-group button + button) {
    border-top-color: var(--border);
  }

  :global(:root[data-theme='dark']) .map-wrap :global(.maplibregl-ctrl-icon) {
    filter: invert(1);
  }

  .map-wrap :global(.maplibregl-ctrl-attrib) {
    background: color-mix(in srgb, var(--surface) 85%, transparent);
    color: var(--text-muted);
  }

  .map-wrap :global(.maplibregl-ctrl-attrib a) {
    color: var(--text);
  }

  .map-wrap :global(.maplibregl-ctrl-scale) {
    background: color-mix(in srgb, var(--surface) 85%, transparent);
    border-color: var(--text-muted);
    color: var(--text);
  }
</style>
