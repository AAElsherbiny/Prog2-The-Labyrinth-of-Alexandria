import { describe, expect, it } from 'vitest';
import { toScene } from '../scene';
import { stateFrom } from '../testing/state-builder';
import { alcoveWalls, towardsOpen } from './kit-parts';

describe('towardsOpen', () => {
  it('faces the only open neighbour', () => {
    const scene = toScene(stateFrom(['#####', '#S..#', '#####'], { x: 1, y: 1 }));
    expect(towardsOpen(scene.cells[2 * 5 + 2]!, scene)).toBe(Math.PI); // (2,1), north of it, is the only floor
  });

  it('with open sides both ways, faces the one nearer the entrance', () => {
    // (2,2) is a wall with floor north (2,1), east (3,2) and south (2,3); the entrance is up at (1,1).
    const scene = toScene(stateFrom(['#####', '#S..#', '###.#', '#...#', '#####'], { x: 1, y: 1 }));
    const wall = scene.cells[2 * 5 + 2]!;
    expect(towardsOpen(wall, scene)).toBe(Math.PI); // north, towards the entrance
  });

  it('is 0 when no neighbour is known to be open', () => {
    const scene = toScene(stateFrom(['###', '#S#', '###'], { x: 1, y: 1 }));
    expect(towardsOpen(scene.cells[0]!, scene)).toBe(0);
  });
});

describe('alcoveWalls (TH18)', () => {
  it('is just the back slab without side walls', () => {
    expect(alcoveWalls(0.3, 0)).toEqual([{ width: 1, depth: 0.3, x: 0, z: -0.35 }]);
  });

  it('adds a thin wall on each side, flush with the cell side, from the slab to the front edge', () => {
    const [back, left, right] = alcoveWalls(0.3, 0.08);
    expect(back.z + back.depth / 2).toBeCloseTo(-0.2); // the slab's front face
    for (const side of [left, right]) {
      expect(Math.abs(side.x) + side.width / 2).toBeCloseTo(0.5);
      expect(side.z - side.depth / 2).toBeCloseTo(-0.2); // starts at the slab
      expect(side.z + side.depth / 2).toBeCloseTo(0.5); // ends at the front of the cell
    }
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
  });
});
