import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../theme/themes/library.theme';
import { CATACOMBS } from '../theme/themes/catacombs.theme';
import { painterFor } from './canvas2d/painter-registry';
import { TilePainter } from './canvas2d/tile-painter';
import { toScene } from './scene';
import { SECRET_DISTANCE, canHold, pickSecret } from './secret';
import { stateFrom } from './testing/state-builder';

/** A long hall: a wall row above a corridor, so many walls show their south face. */
const HALL = ['######################', '#S...................#', '######################'];
const scene = toScene(stateFrom(HALL, { x: 1, y: 1 }, 30));
const library = painterFor(LIBRARY);
const allShelves = { ...library, wallStyle: () => 'shelf' } as unknown as TilePainter;

describe('story secrets (EG1 to EG3)', () => {
  it('puts the odd book on a shelf wall facing south, far enough from the entrance', () => {
    const secret = pickSecret('shelf', scene, library, null)!;
    expect(secret).not.toBeNull();
    expect(secret.y).toBe(0); // the wall row above the corridor
    expect(Math.abs(secret.x - 1) + Math.abs(secret.y - 1)).toBeGreaterThanOrEqual(SECRET_DISTANCE.shelf);
    expect(library.wallStyle(scene.cells[secret.x]!, scene)).toBe('shelf');
    expect(secret.found).toBe(false);
  });

  it('never moves once picked, whatever is seen later', () => {
    const first = pickSecret('shelf', toScene(stateFrom(HALL.map((r) => r.slice(0, 12) + '?'.repeat(10)), { x: 1, y: 1 }, 30)),
      allShelves, null)!;
    expect(pickSecret('shelf', scene, allShelves, first)).toBe(first);
  });

  it('picks the same cell from the same view (lowest hash, not search order)', () => {
    expect(pickSecret('shelf', scene, library, null)).toEqual(pickSecret('shelf', scene, library, null));
  });

  it('does not use walls whose south side is a wall or unknown, nor cells near the entrance', () => {
    const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE')!;
    const bottomWall = scene.cells[2 * 22 + 10]!; // below it: outside the maze
    expect(canHold('shelf', bottomWall, scene, allShelves, entrance)).toBe(false);
    const near = scene.cells[3]!; // (3, 0): 2 steps away
    expect(canHold('shelf', near, scene, allShelves, entrance)).toBe(false);
  });

  it('puts the coins on plain floor only', () => {
    const coins = pickSecret('coins', scene, library, null);
    expect(coins === null || scene.cells[coins.y * 22 + coins.x]!.type === 'FLOOR').toBe(true);
  });

  it('puts the cartouche on a statue whose south side is open', () => {
    const statues = { ...painterFor(CATACOMBS), wallStyle: () => 'statue' } as unknown as TilePainter;
    const secret = pickSecret('plinth', scene, statues, null)!;
    expect(secret.y).toBe(0);
  });

  it('has no secret before the entrance is known', () => {
    expect(pickSecret('shelf', toScene(stateFrom(['???', '?.?', '???'], { x: 1, y: 1 })), library, null)).toBeNull();
  });
});
