<script lang="ts">
  import { networkKpis } from '../demand/kpis.ts';
  import { t } from '../i18n/index.ts';
  import { handleLinkClick, ROUTES } from '../lib/router.svelte.ts';
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import Segmented from '../ui/Segmented.svelte';
  import StatTile from '../ui/StatTile.svelte';
  import type { Speed } from './clock.svelte.ts';
  import type { GameSession } from './session.svelte.ts';
  import { formatClock, hudFigures } from './hud.ts';

  let { session }: { session: GameSession } = $props();
  const clock = $derived(session.clock);
  const editor = $derived(session.editor);
  const demand = $derived(session.demand);

  // Seule une demande calculée compte : chargement ou échec valent « indisponible ».
  const figures = $derived(
    hudFigures(
      networkKpis(editor.network, demand.status === 'unavailable' ? null : demand.result),
      demand.status === 'unavailable' ? null : demand.result,
    ),
  );
  const time = $derived(formatClock(clock.minuteOfDay));
  const railPercent = $derived(
    figures.railShare === null ? null : Math.round(figures.railShare * 100),
  );
  const hint = $derived(
    demand.status === 'unavailable' ? t('hud.unavailable') : t('hud.notComputed'),
  );

  const speeds: { value: Speed; label: string; aria: string }[] = [
    { value: 'pause', label: '❚❚', aria: t('hud.speedPause') },
    { value: 'x1', label: '×1', aria: t('hud.speedX1') },
    { value: 'x4', label: '×4', aria: t('hud.speedX4') },
    { value: 'x16', label: '×16', aria: t('hud.speedX16') },
  ];

  function value(text: string | null): string {
    return text ?? t('hud.none');
  }
</script>

<header class="hud">
  <a class="brand" href={ROUTES.home} onclick={handleLinkClick}>
    <span class="logo" aria-hidden="true"></span>
    <span class="name">{t('app.name')}</span>
  </a>
  <div class="clock figure">
    {t('hud.day', { day: clock.day + 1 })} · {time}
  </div>
  <Segmented label={t('hud.speedLabel')} options={speeds} bind:value={session.clock.speed} />
  <div
    class="share"
    role="meter"
    aria-label={t('hud.modalShare')}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={railPercent ?? 0}
    aria-valuetext={railPercent === null ? hint : undefined}
  >
    <div class="bar" aria-hidden="true">
      <span class="rail" style:width="{railPercent ?? 0}%"></span>
      <span class="car"></span>
    </div>
    <div class="legend figure" aria-hidden="true">
      {#if railPercent === null}
        <span>{t('hud.modalShare')} {t('hud.none')}</span>
      {:else}
        <span>{t('hud.rail', { share: railPercent })}</span>
        <span>{t('hud.car', { share: 100 - railPercent })}</span>
      {/if}
    </div>
  </div>
  <div class="tiles">
    <StatTile label={t('hud.capex')} value={figures.capex} />
    <StatTile
      label={t('hud.balance')}
      value={value(figures.balance)}
      hint={figures.balance === null ? hint : undefined}
    />
    <StatTile
      label={t('hud.trips')}
      value={value(figures.tripsPerDay)}
      hint={figures.tripsPerDay === null ? hint : undefined}
    />
    <StatTile
      label={t('hud.co2')}
      value={value(figures.co2)}
      hint={figures.co2 === null ? hint : undefined}
    />
  </div>
  <ThemeToggle />
</header>

<style>
  .hud {
    display: flex;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    flex-wrap: wrap;
    min-height: 60px;
    padding: var(--space-1) var(--space-4);
    border-bottom: var(--border-strong);
    background: var(--surface);
    color: var(--text);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text);
    font: 800 1rem var(--font-display);
    font-stretch: 85%;
    text-decoration: none;
  }
  .logo {
    width: 1.5rem;
    height: 0.5rem;
    border-radius: 999px;
    background: var(--signal-yellow);
    border: var(--border-strong);
  }
  .clock {
    font: 700 1rem var(--font-mono);
    white-space: nowrap;
  }
  .share {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 9rem;
    flex: 0 1 14rem;
  }
  .bar {
    display: flex;
    height: 0.75rem;
    border: var(--border-strong);
    border-radius: 999px;
    overflow: hidden;
  }
  .bar .rail {
    background: var(--rail);
  }
  .bar .car {
    flex: 1;
    background: var(--car);
  }
  .legend {
    display: flex;
    justify-content: space-between;
    font: 600 0.7rem var(--font-mono);
    color: var(--text);
  }
  .tiles {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    margin-left: auto;
  }
  .tiles :global(.tile) {
    padding: 2px var(--space-3);
  }
  @media (max-width: 1279px) {
    /* Masqué visuellement, gardé pour le nom accessible du lien. */
    .name {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .share {
      min-width: 7rem;
    }
  }
  /* Sous 768 px : heure, vitesse et part du train seulement. */
  @media (max-width: 767px) {
    .tiles {
      display: none;
    }
    .hud {
      gap: var(--space-2);
    }
    .share {
      flex: 1 1 8rem;
    }
  }
</style>
