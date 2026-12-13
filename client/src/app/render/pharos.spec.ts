import { describe, expect, it } from 'vitest';
import { PHAROS_GAP, pharosOf, pharosSide2d } from './pharos';
import { toScene } from './scene';
import { stateFrom } from './testing/state-builder';

/** A 9 x 7 maze: floor inside a wall, the entrance at (x, y), and extra walls where asked. */
function maze(x: number, y: number, walls: [number, number][] = []): string[] {
  return Array.from({ length: 7 }, (_, row) => Array.from({ length: 9 }, (__, col) => {
    if (col === x && row === y) return 'S';
    if (walls.some(([wx, wy]) => wx === col && wy === row)) return '#';
    return row === 0 || row === 6 || col === 0 || col === 8 ? '#' : '.';
  }).join(''));
}

describe('pharosOf (TH12)', () => {
  it('stands straight ahead of the first view from the entrance, beyond the maze', () => {
    // From (4,1) the first open neighbour is below: the tower is south, in line with the entrance.
    expect(pharosOf(toScene(stateFrom(maze(4, 1), { x: 4, y: 1 }))))
      .toEqual({ side: 'south', x: 4.5, y: 7 + PHAROS_GAP });
    // Below and right walled up, above open: north.
    expect(pharosOf(toScene(stateFrom(maze(4, 5, [[4, 6], [5, 5]]), { x: 4, y: 5 }))))
      .toEqual({ side: 'north', x: 4.5, y: -PHAROS_GAP });
    // Only the left is open: west.
    expect(pharosOf(toScene(stateFrom(maze(7, 5, [[7, 6], [8, 5], [7, 4]]), { x: 7, y: 5 }))))
      .toEqual({ side: 'west', x: -PHAROS_GAP, y: 5.5 });
    // Below walled, right open: east.
    expect(pharosOf(toScene(stateFrom(maze(1, 3, [[1, 4]]), { x: 1, y: 3 }))))
      .toEqual({ side: 'east', x: 9 + PHAROS_GAP, y: 3.5 });
  });

  it('is null without an entrance in the scene', () => {
    expect(pharosOf(toScene(stateFrom(['###', '#.#', '###'], { x: 1, y: 1 })))).toBeNull();
    expect(pharosSide2d(toScene(stateFrom(['###', '#.#', '###'], { x: 1, y: 1 })))).toBeNull();
  });
});

describe('pharosSide2d (TH12)', () => {
  it('uses the 3D side, except south, which would cover the maze in the 3/4 view', () => {
    expect(pharosSide2d(toScene(stateFrom(maze(4, 5, [[4, 6], [5, 5]]), { x: 4, y: 5 })))).toBe('north');
    // 3D says south; 2D takes the nearest of north, west and east instead.
    expect(pharosSide2d(toScene(stateFrom(maze(4, 1), { x: 4, y: 1 })))).toBe('north');
    expect(pharosSide2d(toScene(stateFrom(maze(1, 3), { x: 1, y: 3 })))).toBe('west');
  });
});
