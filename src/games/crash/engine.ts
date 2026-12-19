import { randomUint32 } from '../../utils/rng';
import { round2 } from '../../utils/format';

export const CRASH_HOUSE_EDGE = 0.03;

/** Bustabit-style curve. Instant 1.00x about 1/33 of rounds ≈ 3% house edge. */
export function generateCrashPoint(): number {
  const h = randomUint32();
  if (h % 33 === 0) return 1;
  const e = 2 ** 32;
  const point = Math.floor((100 * e - h) / (e - h)) / 100;
  return Math.max(1, round2(point));
}

export function crashMultiplierAt(elapsedMs: number): number {
  return round2(Math.max(1, Math.exp(0.00006 * elapsedMs)));
}

export function crashRtp(): number {
  return 1 - CRASH_HOUSE_EDGE;
}
