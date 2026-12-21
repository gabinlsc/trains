import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from './session.svelte.ts';

/** Simule `matchMedia` : les requêtes en `max-width` valent vrai sous la largeur donnée. */
function viewport(width: number): void {
  vi.stubGlobal('matchMedia', (query: string) => {
    const max = /max-width:\s*(\d+)px/.exec(query);
    return { matches: max ? width <= Number(max[1]) : false };
  });
}

describe('session de jeu', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('connaît la taille de l’écran dès la première image', () => {
    viewport(375);
    const phone = new GameSession();
    expect(phone.small).toBe(true);
    expect(phone.narrow).toBe(true);
    phone.dispose();

    viewport(1000);
    const tablet = new GameSession();
    expect(tablet.small).toBe(false);
    expect(tablet.narrow).toBe(true);
    tablet.dispose();

    viewport(1600);
    const desktop = new GameSession();
    expect(desktop.small).toBe(false);
    expect(desktop.narrow).toBe(false);
    desktop.dispose();
  });

  it('reste en mise en page bureau sans matchMedia', () => {
    const session = new GameSession();
    expect(session.small).toBe(false);
    expect(session.narrow).toBe(false);
    session.dispose();
  });

  it('retient les onglets visités, que l’onglet change par openTab ou par la sélection', () => {
    const session = new GameSession();
    expect([...session.visitedTabs]).toEqual(['build']);
    session.openTab('stats');
    session.tab = 'finance';
    expect(session.visitedTabs.has('stats')).toBe(true);
    expect(session.visitedTabs.has('finance')).toBe(true);
    expect(session.visitedTabs.has('game')).toBe(false);
    session.dispose();
  });

  it('montre l’éditeur : onglet Construire (ou Gares) et panneau déplié', () => {
    const session = new GameSession();
    session.openTab('stats');
    session.panelOpen = false;
    session.revealEditor();
    expect(session.tab).toBe('build');
    expect(session.panelOpen).toBe(true);

    session.openTab('stations');
    session.panelOpen = false;
    session.revealEditor();
    expect(session.tab).toBe('stations');
    expect(session.panelOpen).toBe(true);
    session.dispose();
  });
});
