import type { Tool } from '../editor/store.svelte.ts';
import type { PanelTab } from './session.svelte.ts';

export type ShortcutAction =
  | { kind: 'tool'; tool: Tool }
  | { kind: 'tab'; tab: PanelTab }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'finish' }
  | { kind: 'cancel' }
  | { kind: 'back' }
  | { kind: 'delete' }
  | { kind: 'help' };

export interface ShortcutEvent {
  key: string;
  /** Position physique de la touche (`Digit2`) ; absente, seule `key` compte. */
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  /** La cible de l'événement est un champ de saisie. */
  typing: boolean;
}

export interface ShortcutContext {
  tool: Tool;
  drafting: boolean;
  lineDraftLength: number;
  hasSelection: boolean;
}

const TOOL_KEYS: Readonly<Record<string, Tool>> = {
  '1': 'draw',
  t: 'draw',
  '2': 'station',
  '3': 'junction',
  l: 'line',
  v: 'select',
  s: 'select',
  d: 'delete',
};

/** Outil d'un chiffre repéré par sa position : sur AZERTY, `key` vaut « & », « é », « " ». */
function digitTool(code: string | undefined): Tool | undefined {
  const match = /^(?:Digit|Numpad)([1-3])$/.exec(code ?? '');
  return match ? TOOL_KEYS[match[1] as string] : undefined;
}

/** Traduit une touche en action de l'interface, ou null si elle n'en déclenche aucune. */
export function shortcutAction(event: ShortcutEvent, ctx: ShortcutContext): ShortcutAction | null {
  if (event.typing) return null;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key === 'z') return { kind: event.shiftKey ? 'redo' : 'undo' };
    if (key === 'y') return { kind: 'redo' };
    return null;
  }
  const tool = TOOL_KEYS[key] ?? (event.shiftKey ? undefined : digitTool(event.code));
  if (tool) return { kind: 'tool', tool };
  if (key === 'b') return { kind: 'tab', tab: 'stats' };
  if (key === '?') return { kind: 'help' };
  const lineMode = ctx.tool === 'line';
  if (key === 'enter') return lineMode || ctx.drafting ? { kind: 'finish' } : null;
  if (key === 'escape') return { kind: 'cancel' };
  if (key === 'backspace') {
    if (lineMode) return ctx.lineDraftLength > 0 ? { kind: 'back' } : null;
    if (ctx.drafting) return { kind: 'back' };
    return ctx.hasSelection ? { kind: 'delete' } : null;
  }
  if (key === 'delete') return ctx.hasSelection ? { kind: 'delete' } : null;
  return null;
}
