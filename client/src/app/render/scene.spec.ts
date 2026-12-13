import { describe, expect, it } from 'vitest';
import { cellAt, cellNoise, isWall, stepDirection, toScene } from './scene';
import { stateFrom } from './testing/state-builder';

const MAP = [
  '#########',
  '#S......#',
  '#.......#',
  '#.......#',
  '#.......#',
  '#......E#',
  '#########',
];

describe('toScene', () => {
  it('turns HIDDEN cells into null and keeps the others with their type', () => {
    const scene = toScene(stateFrom(['??#', '.S.'], { x: 1, y: 1 }));
    expect(scene.cells[0]).toBeNull();
    expect(scene.cells[1]).toBeNull();
    expect(scene.cells[2]).toEqual({ x: 2, y: 0, type: 'WALL', lit: true });
    expect(cellAt(scene, 1, 1)?.type).toBe('ENTRANCE');
  });

  it('marks VISIBLE cells lit and EXPLORED cells not lit', () => {
    const scene = toScene(stateFrom(MAP, { x: 1, y: 1 }));
    expect(cellAt(scene, 2, 2)?.lit).toBe(true);
    expect(cellAt(scene, 7, 5)?.lit).toBe(false);
  });

  it('reads the lantern radius from the farthest VISIBLE cell, not from a constant', () => {
    expect(toScene(stateFrom(MAP, { x: 4, y: 3 }, 3)).lanternRadius).toBe(3);
    expect(toScene(stateFrom(MAP, { x: 4, y: 3 }, 2)).lanternRadius).toBeCloseTo(2, 5);
  });

  it('gives radius 0 when nothing is visible', () => {
    expect(toScene(stateFrom(['???'], { x: 1, y: 0 })).lanternRadius).toBe(0);
  });

  it('passes hero, enemies, gems and status through unchanged', () => {
    const state = stateFrom(MAP, { x: 2, y: 2 }, 3, { enemies: [{ x: 3, y: 3 }], gems: [{ x: 2, y: 3 }], status: 'WON' });
    const scene = toScene(state);
    expect(scene.hero).toEqual({ x: 2, y: 2 });
    expect(scene.enemies).toEqual([{ x: 3, y: 3 }]);
    expect(scene.gems).toEqual([{ x: 2, y: 3 }]);
    expect(scene.status).toBe('WON');
  });
});

describe('cellAt and isWall', () => {
  const scene = toScene(stateFrom(['#?', '..'], { x: 0, y: 1 }));

  it('returns null off the grid', () => {
    expect(cellAt(scene, -1, 0)).toBeNull();
    expect(cellAt(scene, 2, 0)).toBeNull();
    expect(cellAt(scene, 0, 2)).toBeNull();
  });

  it('treats hidden and off-grid cells as not known walls', () => {
    expect(isWall(scene, 0, 0)).toBe(true);
    expect(isWall(scene, 1, 0)).toBe(false);
    expect(isWall(scene, 5, 5)).toBe(false);
  });
});

describe('cellNoise', () => {
  it('is the same for the same cell and salt, every time', () => {
    expect(cellNoise(3, 7, 1)).toBe(cellNoise(3, 7, 1));
  });

  it('differs between salts and stays in [0, 1)', () => {
    expect(cellNoise(3, 7, 1)).not.toBe(cellNoise(3, 7, 2));
    for (let i = 0; i < 500; i++) {
      const n = cellNoise(i, i * 3, i % 7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });
});

describe('stepDirection', () => {
  it('names one-cell steps', () => {
    expect(stepDirection({ x: 1, y: 1 }, { x: 2, y: 1 })).toBe('RIGHT');
    expect(stepDirection({ x: 1, y: 1 }, { x: 0, y: 1 })).toBe('LEFT');
    expect(stepDirection({ x: 1, y: 1 }, { x: 1, y: 2 })).toBe('DOWN');
    expect(stepDirection({ x: 1, y: 1 }, { x: 1, y: 0 })).toBe('UP');
  });

  it('returns null for staying, diagonals and jumps (loophole, back to entrance)', () => {
    expect(stepDirection({ x: 1, y: 1 }, { x: 1, y: 1 })).toBeNull();
    expect(stepDirection({ x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
    expect(stepDirection({ x: 1, y: 1 }, { x: 9, y: 1 })).toBeNull();
  });
});
