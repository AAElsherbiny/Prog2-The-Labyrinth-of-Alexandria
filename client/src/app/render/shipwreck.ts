import { PositionDto } from '../models';
import { nearEntrance } from './near-entrance';
import { Scene, cellAt, cellNoise } from './scene';

/** The two wall cells the sunken city's one shipwreck lies across. */
export interface Shipwreck {
  /** Where the ship is drawn from. */
  bow: PositionDto;
  /** The neighbouring wall cell, right of or below the bow. */
  stern: PositionDto;
}

const cache = new WeakMap<Scene, Shipwreck | null>();

/**
 * Where the shipwreck lies (TH21): a pair of neighbouring wall cells right in
 * front of the diver when he arrives.
 *
 * Every pair of walls near the entrance (NEAR_ENTRANCE) is scored, lowest
 * wins: first, pairs in the outer wall lose to pairs inside the maze, and
 * pairs with no open cell beside them lose to pairs facing open water (a ship
 * half hidden by a wall reads badly); then the pair nearest to the point ahead
 * of the entrance in the starting direction wins; a hash breaks ties. Only
 * cells known from the first turn are looked at (see near-entrance.ts), so
 * there is one ship and it never moves.
 *
 * @param scene the scene
 * @returns the wreck, or null when no two neighbouring walls lie near the entrance
 */
export function shipwreckOf(scene: Scene): Shipwreck | null {
  if (cache.has(scene)) {
    return cache.get(scene) ?? null;
  }
  const around = nearEntrance(scene);
  let best: Shipwreck | null = null;
  let lowest = Infinity;
  if (around) {
    const { near, open, edge, ahead } = around;
    for (const c of scene.cells) {
      if (c?.type !== 'WALL' || !near(c.x, c.y)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const other = cellAt(scene, c.x + dx, c.y + dy);
        if (other?.type !== 'WALL' || !near(other.x, other.y)) continue;
        // the long sides of the pair: above and below it when it lies east-west, else left and right
        const facesWater = [c, other].some((w) => (dx === 1
          ? open(w.x, w.y - 1) || open(w.x, w.y + 1)
          : open(w.x - 1, w.y) || open(w.x + 1, w.y)));
        const score = (edge(c.x, c.y) || edge(other.x, other.y) ? 1000 : 0) + (facesWater ? 0 : 100)
          + (c.x + dx / 2 - ahead.x) ** 2 + (c.y + dy / 2 - ahead.y) ** 2 + cellNoise(c.x, c.y, 170 + dx) * 0.01;
        if (score < lowest) {
          lowest = score;
          best = { bow: { x: c.x, y: c.y }, stern: { x: other.x, y: other.y } };
        }
      }
    }
  }
  cache.set(scene, best);
  return best;
}
