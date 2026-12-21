export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error';
}

const MAX_VISIBLE = 3;

/** File de notifications éphémères : trois au plus, la plus ancienne sort. */
export class ToastQueue {
  items = $state<Toast[]>([]);
  #next = 1;

  push(text: string, kind: Toast['kind'] = 'info', ttlMs = 5000): number {
    const id = this.#next++;
    this.items = [...this.items, { id, text, kind }].slice(-MAX_VISIBLE);
    setTimeout(() => {
      this.dismiss(id);
    }, ttlMs);
    return id;
  }

  dismiss(id: number): void {
    this.items = this.items.filter((i) => i.id !== id);
  }
}

export const toasts = new ToastQueue();
