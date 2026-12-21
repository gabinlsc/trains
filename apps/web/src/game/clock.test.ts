import { describe, expect, it } from 'vitest';
import { GameClock, SPEED_FACTOR } from './clock.svelte.ts';

describe('GameClock', () => {
  it('démarre à 6 h, jour 0, vitesse ×1', () => {
    const clock = new GameClock();
    expect(clock.minuteOfDay).toBe(360);
    expect(clock.day).toBe(0);
    expect(clock.speed).toBe('x1');
  });

  it('expose les facteurs de vitesse', () => {
    expect(SPEED_FACTOR).toEqual({ pause: 0, x1: 60, x4: 240, x16: 960 });
  });

  it('à ×1, 60 s réelles font 60 minutes de jeu', () => {
    const clock = new GameClock();
    clock.advance(60_000);
    expect(clock.minuteOfDay).toBe(420);
  });

  it('ne bouge pas en pause', () => {
    const clock = new GameClock();
    clock.setSpeed('pause');
    clock.advance(60_000);
    expect(clock.minuteOfDay).toBe(360);
    expect(clock.day).toBe(0);
  });

  it('passe minuit et incrémente le jour', () => {
    const clock = new GameClock();
    clock.minuteOfDay = 23 * 60 + 30;
    clock.advance(60_000);
    expect(clock.minuteOfDay).toBeCloseTo(30);
    expect(clock.day).toBe(1);
  });

  it('à ×16, 1 000 ms ajoutent 16 minutes', () => {
    const clock = new GameClock();
    clock.setSpeed('x16');
    clock.advance(1000);
    expect(clock.minuteOfDay).toBeCloseTo(376);
  });

  it('plusieurs jours en un seul pas', () => {
    const clock = new GameClock();
    clock.setSpeed('x16');
    clock.advance(200_000); // 3200 min = 2 j + 320 min
    expect(clock.day).toBe(2);
    expect(clock.minuteOfDay).toBeCloseTo(680);
  });

  it('ignore une durée négative', () => {
    const clock = new GameClock();
    clock.advance(-5000);
    expect(clock.minuteOfDay).toBe(360);
    expect(clock.day).toBe(0);
  });
});
