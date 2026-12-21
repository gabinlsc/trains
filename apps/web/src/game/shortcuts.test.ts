import { describe, expect, it } from 'vitest';
import { shortcutAction, type ShortcutEvent } from './shortcuts.ts';

const ctx = { tool: 'select' as const, drafting: false, lineDraftLength: 0, hasSelection: false };
const press = (key: string, extra: Partial<ShortcutEvent> = {}): ShortcutEvent => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  typing: false,
  ...extra,
});

describe('raccourcis clavier', () => {
  it('choisit l’outil', () => {
    expect(shortcutAction(press('1'), ctx)).toEqual({ kind: 'tool', tool: 'draw' });
    expect(shortcutAction(press('t'), ctx)).toEqual({ kind: 'tool', tool: 'draw' });
    expect(shortcutAction(press('T'), ctx)).toEqual({ kind: 'tool', tool: 'draw' });
    expect(shortcutAction(press('2'), ctx)).toEqual({ kind: 'tool', tool: 'station' });
    expect(shortcutAction(press('3'), ctx)).toEqual({ kind: 'tool', tool: 'junction' });
    expect(shortcutAction(press('d'), ctx)).toEqual({ kind: 'tool', tool: 'delete' });
    expect(shortcutAction(press('l'), ctx)).toEqual({ kind: 'tool', tool: 'line' });
    expect(shortcutAction(press('v'), ctx)).toEqual({ kind: 'tool', tool: 'select' });
    expect(shortcutAction(press('s'), ctx)).toEqual({ kind: 'tool', tool: 'select' });
  });

  it('accepte les chiffres par la position de la touche (AZERTY, pavé numérique)', () => {
    const azerty = (key: string, code: string) => press(key, { code });
    expect(shortcutAction(azerty('&', 'Digit1'), ctx)).toEqual({ kind: 'tool', tool: 'draw' });
    expect(shortcutAction(azerty('é', 'Digit2'), ctx)).toEqual({ kind: 'tool', tool: 'station' });
    expect(shortcutAction(azerty('"', 'Digit3'), ctx)).toEqual({ kind: 'tool', tool: 'junction' });
    expect(shortcutAction(azerty('2', 'Numpad2'), ctx)).toEqual({ kind: 'tool', tool: 'station' });
    // Avec Maj ou un modificateur, ce n'est plus un raccourci d'outil.
    expect(shortcutAction({ ...azerty('é', 'Digit2'), shiftKey: true }, ctx)).toBeNull();
    expect(shortcutAction({ ...azerty('é', 'Digit2'), ctrlKey: true }, ctx)).toBeNull();
  });

  it('ouvre les statistiques avec B et l’aide avec ?', () => {
    expect(shortcutAction(press('b'), ctx)).toEqual({ kind: 'tab', tab: 'stats' });
    expect(shortcutAction(press('?', { shiftKey: true }), ctx)).toEqual({ kind: 'help' });
  });

  it('ne fait rien pendant la saisie dans un champ', () => {
    for (const key of ['1', '2', '3', 't', 'd', 's', 'v', 'l', 'b', '?', 'Enter', 'Escape']) {
      expect(shortcutAction(press(key, { typing: true }), ctx)).toBeNull();
    }
    expect(shortcutAction(press('z', { ctrlKey: true, typing: true }), ctx)).toBeNull();
  });

  it('annule et rétablit', () => {
    expect(shortcutAction(press('z', { ctrlKey: true }), ctx)).toEqual({ kind: 'undo' });
    expect(shortcutAction(press('z', { metaKey: true }), ctx)).toEqual({ kind: 'undo' });
    expect(shortcutAction(press('Z', { ctrlKey: true, shiftKey: true }), ctx)).toEqual({
      kind: 'redo',
    });
    expect(shortcutAction(press('y', { ctrlKey: true }), ctx)).toEqual({ kind: 'redo' });
    expect(shortcutAction(press('s', { ctrlKey: true }), ctx)).toBeNull();
  });

  it('termine, annule et recule selon l’outil et le tracé', () => {
    const line = { ...ctx, tool: 'line' as const, lineDraftLength: 2 };
    expect(shortcutAction(press('Enter'), line)).toEqual({ kind: 'finish' });
    expect(shortcutAction(press('Enter'), { ...ctx, drafting: true })).toEqual({ kind: 'finish' });
    expect(shortcutAction(press('Enter'), ctx)).toBeNull();
    expect(shortcutAction(press('Escape'), line)).toEqual({ kind: 'cancel' });
    expect(shortcutAction(press('Escape'), ctx)).toEqual({ kind: 'cancel' });
    expect(shortcutAction(press('Backspace'), line)).toEqual({ kind: 'back' });
    expect(shortcutAction(press('Backspace'), { ...ctx, tool: 'line' })).toBeNull();
    expect(shortcutAction(press('Backspace'), { ...ctx, drafting: true })).toEqual({
      kind: 'back',
    });
  });

  it('supprime la sélection avec Suppr ou Retour arrière', () => {
    const selected = { ...ctx, hasSelection: true };
    expect(shortcutAction(press('Delete'), selected)).toEqual({ kind: 'delete' });
    expect(shortcutAction(press('Backspace'), selected)).toEqual({ kind: 'delete' });
    expect(shortcutAction(press('Delete'), ctx)).toBeNull();
  });
});
