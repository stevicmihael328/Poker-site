import { randomInt } from '../../utils/rng';
import { round2 } from '../../utils/format';

export const DICE_HOUSE_EDGE = 0.01;

export function rollDice(): number {
  return randomInt(10000) / 100;
}

export function winChance(target: number, mode: 'over' | 'under'): number {
  const chance = mode === 'over' ? (99.99 - target) : target;
  return Math.max(0.01, Math.min(98, round2(chance)));
}

export function diceMultiplier(target: number, mode: 'over' | 'under'): number {
  const chance = winChance(target, mode) / 100;
  return round2((1 - DICE_HOUSE_EDGE) / chance);
}

export function diceWins(roll: number, target: number, mode: 'over' | 'under'): boolean {
  return mode === 'over' ? roll > target : roll < target;
}
