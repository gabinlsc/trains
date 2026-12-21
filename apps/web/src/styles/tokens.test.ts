import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** Corps du premier bloc dont l'en-tête contient `header`. */
function block(header: string): string {
  const start = css.indexOf(header);
  if (start < 0) throw new Error(`Bloc introuvable : ${header}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error(`Bloc non fermé : ${header}`);
}

function names(body: string): string[] {
  return [...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1] ?? '');
}

const light = block(':root {');

const COLORS: Record<string, string> = {
  ink: '#13213A',
  paper: '#FFFDF8',
  land: '#F3EEE3',
  sea: '#CFE3E8',
  'signal-yellow': '#FFC93C',
  'line-a': '#D7263D',
  'line-b': '#1F5FBF',
  'line-c': '#F0A202',
  rail: '#13897F',
  car: '#E4703A',
};

describe('jetons de design', () => {
  for (const [name, value] of Object.entries(COLORS)) {
    it(`définit --${name} en ${value}`, () => {
      expect(light).toMatch(new RegExp(`--${name}:\\s*${value};`, 'i'));
    });
  }

  it('définit les polices, bordures, ombre et rayon', () => {
    for (const n of [
      '--font-display',
      '--font-sans',
      '--font-mono',
      '--border-strong',
      '--shadow-block',
      '--radius-l',
      '--line-d',
      '--line-e',
    ]) {
      expect(names(light)).toContain(n);
    }
  });

  it('garde les anciens noms définis', () => {
    for (const n of [
      '--bg',
      '--surface',
      '--text',
      '--text-muted',
      '--border',
      '--accent',
      '--accent-contrast',
      '--signal',
    ]) {
      expect(names(light)).toContain(n);
    }
  });

  it('les deux blocs sombres définissent les mêmes variables', () => {
    const media = names(block('prefers-color-scheme: dark')).sort();
    const attr = names(block("[data-theme='dark']")).sort();
    expect(media.length).toBeGreaterThan(0);
    expect(media).toEqual(attr);
  });
});
