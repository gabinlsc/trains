import { describe, expect, it } from 'vitest';
import { EditorStore } from './store.svelte.ts';

describe('EditorStore en consultation seule', () => {
  it('refuse déplacement, suppression, annulation et rétablissement', () => {
    const store = new EditorStore();
    const id = store.finishDraw([{ position: [2.0, 47.0] }, { position: [2.2, 47.1] }]);
    expect(id).not.toBeNull();
    const nodeId = Object.keys(store.network.nodes)[0] ?? '';
    const before = store.network;

    store.readOnly = true;
    store.moveNode(nodeId, [3, 48]);
    store.select(id ?? '');
    store.deleteSelection();
    store.undo();
    expect(store.network).toBe(before);
    expect(store.canUndo).toBe(true);

    store.readOnly = false;
    store.undo();
    expect(store.network).not.toBe(before);
    store.readOnly = true;
    store.redo();
    expect(Object.keys(store.network.segments)).toHaveLength(0);
  });
});
