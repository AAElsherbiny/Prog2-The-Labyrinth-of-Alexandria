import { Direction, PositionDto } from '../models';
import { stepDirection } from './scene';

/**
 * Guesses which way each visible enemy faces. Without enemy ids (TH8), an enemy
 * is matched to the one previous enemy exactly one step away; otherwise it keeps
 * facing down. Only the drawing uses this.
 *
 * @param now enemies in the new state
 * @param before enemies in the previous state
 * @param facing facings computed last time, by index of `before`
 * @returns one facing per enemy in `now`
 */
export function facingOf(now: PositionDto[], before: PositionDto[], facing: Direction[]): Direction[] {
  return now.map((e) => {
    const candidates = before
      .map((b, i) => ({ dir: stepDirection(b, e), same: b.x === e.x && b.y === e.y, i }))
      .filter((c) => c.dir || c.same);
    if (candidates.length !== 1) {
      return 'DOWN';
    }
    const c = candidates[0];
    return c.dir ?? facing[c.i] ?? 'DOWN';
  });
}
