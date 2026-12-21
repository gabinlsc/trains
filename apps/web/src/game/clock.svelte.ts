export type Speed = 'pause' | 'x1' | 'x4' | 'x16';

/** Minutes de jeu par minute réelle (à ×1, une journée dure 24 minutes). */
export const SPEED_FACTOR: Record<Speed, number> = { pause: 0, x1: 60, x4: 240, x16: 960 };

const DAY_MINUTES = 1440;
const START_MINUTE = 360;

/** Horloge de la partie : heure du jour, jours écoulés et vitesse. */
export class GameClock {
  minuteOfDay = $state(START_MINUTE);
  day = $state(0);
  speed = $state<Speed>('x1');

  advance(realMs: number): void {
    if (!(realMs > 0)) return;
    const total = this.minuteOfDay + (realMs * SPEED_FACTOR[this.speed]) / 60_000;
    const days = Math.floor(total / DAY_MINUTES);
    this.day += days;
    this.minuteOfDay = total - days * DAY_MINUTES;
  }

  setSpeed(speed: Speed): void {
    this.speed = speed;
  }
}
