<script lang="ts">
  import { onMount } from 'svelte';
  import { GameStorage } from '../storage/projects.ts';
  import { t } from '../i18n/index.ts';
  import { handleLinkClick, ROUTES } from '../lib/router.svelte.ts';
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import Button from '../ui/Button.svelte';
  import Emblem from '../ui/Emblem.svelte';
  import Panel from '../ui/Panel.svelte';

  const year = new Date().getFullYear();
  let saved = $state<{ name: string; date: string } | null>(null);

  onMount(() => {
    // Stockage indisponible ou illisible : pas d'encart, sans bruit.
    new GameStorage()
      .load()
      .then((game) => {
        if (game) {
          saved = {
            name: game.name,
            date: new Date(game.savedAt).toLocaleString('fr-FR', {
              dateStyle: 'long',
              timeStyle: 'short',
            }),
          };
        }
      })
      .catch(() => {
        saved = null;
      });
  });
</script>

<main class="landing">
  <header class="top">
    <a class="brand" href={ROUTES.home} onclick={handleLinkClick}>
      <Emblem />
      <span class="name">{t('app.name')}</span>
    </a>
    <nav>
      <a href={ROUTES.rollingStock} onclick={handleLinkClick}>{t('nav.rollingStock')}</a>
      <ThemeToggle />
    </nav>
  </header>

  <section class="hero">
    <h1>{t('landing.title')}</h1>
    <p class="lead">{t('landing.lead')}</p>
  </section>

  <div class="modes" role="group" aria-label={t('landing.modes')}>
    <Panel label={t('landing.career.title')} class="mode">
      <div class="card">
        <h2>{t('landing.career.title')}</h2>
        <span class="soon">{t('landing.career.soon')}</span>
        <p>{t('landing.career.text')}</p>
        <Button disabled>{t('landing.career.title')}</Button>
      </div>
    </Panel>
    <Panel label={t('landing.free.title')} class="mode">
      <div class="card">
        <h2>{t('landing.free.title')}</h2>
        <p>{t('landing.free.text')}</p>
        <a class="cta" href={ROUTES.map} onclick={handleLinkClick}>{t('landing.openMap')}</a>
      </div>
    </Panel>
  </div>

  {#if saved}
    <Panel label={t('landing.resume.title')} class="resume">
      <div class="card">
        <h2>{t('landing.resume.title')}</h2>
        <p>{t('landing.resume.text', { name: saved.name, date: saved.date })}</p>
        <a class="cta" href={ROUTES.map} onclick={handleLinkClick}>{t('landing.resume.action')}</a>
      </div>
    </Panel>
  {/if}

  <footer>
    <p>{t('footer.attribution')}</p>
    <p>© {year} {t('app.name')}</p>
  </footer>
</main>

<style>
  .landing {
    max-width: 60rem;
    margin: 0 auto;
    padding: var(--space-6) var(--space-6) var(--space-8);
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-12);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text);
    font: 800 1.15rem var(--font-display);
    font-stretch: 85%;
    text-decoration: none;
  }
  nav {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }
  nav a {
    color: var(--text);
    font-weight: 600;
  }
  h1 {
    margin: 0;
    max-width: 14ch;
    font: 800 clamp(2.6rem, 8vw, 5rem) / 1 var(--font-display);
    font-stretch: 85%;
    letter-spacing: -0.02em;
  }
  .lead {
    max-width: 40rem;
    margin: var(--space-4) 0 0;
    font-size: 1.125rem;
  }
  .modes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: var(--space-4);
    margin: var(--space-8) 0 var(--space-6);
  }
  .card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
    height: 100%;
    padding: var(--space-4);
  }
  h2 {
    margin: 0;
    font: 800 1.5rem var(--font-display);
    font-stretch: 85%;
  }
  .card p {
    margin: 0 0 var(--space-2);
  }
  .soon {
    padding: 0 var(--space-2);
    font: 700 0.75rem var(--font-sans);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: var(--signal-yellow);
    color: #13213a;
    border: var(--border-strong);
    border-radius: 999px;
  }
  .cta {
    display: inline-flex;
    align-items: center;
    min-height: 2.5rem;
    margin-top: auto;
    padding: 0 var(--space-4);
    font: 700 0.9rem var(--font-sans);
    color: #13213a;
    text-decoration: none;
    background: var(--signal-yellow);
    border: var(--border-strong);
    border-radius: var(--radius-m);
  }
  .cta:hover {
    box-shadow: 2px 2px 0 var(--text);
  }
  .cta:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  footer {
    margin-top: var(--space-12);
    padding-top: var(--space-4);
    border-top: 1px solid var(--border);
    font-size: 0.875rem;
    color: var(--text-muted);
  }
  footer p {
    margin: 0 0 var(--space-1);
  }
</style>
