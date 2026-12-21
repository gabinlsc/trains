import { describe, expect, it } from 'vitest';
import { saveNotice } from './notices.ts';

describe('notifications de sauvegarde', () => {
  it('signale le passage à une erreur ou à un stockage indisponible, une fois', () => {
    expect(saveNotice('saving', 'error')).toBe('error');
    expect(saveNotice('idle', 'unavailable')).toBe('unavailable');
    expect(saveNotice('error', 'error')).toBeNull();
    expect(saveNotice('error', 'saving')).toBeNull();
    expect(saveNotice('saved', 'saving')).toBeNull();
  });

  it('signale de nouveau une erreur après une réussite', () => {
    expect(saveNotice('saved', 'error')).toBe('error');
  });
});
