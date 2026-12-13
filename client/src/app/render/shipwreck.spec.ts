import { describe, expect, it } from 'vitest';
import { toScene } from './scene';
import { shipwreckOf } from './shipwreck';
import { stateFrom } from './testing/state-builder';

const MAZE = [
  '#########',
  '#S#.....#',
  '#.#.###.#',
  '#.......#',
  '#.##.##E#',
  '#########',
];

const near = (p: { x: number; y: number }, e: { x: number; y: number }) => (p.x - e.x) ** 2 + (p.y - e.y) ** 2 <= 9;

describe('shipwreckOf (TH21)', () => {
  it('lies across two neighbouring wall cells near the entrance', () => {
    const wreck = shipwreckOf(toScene(stateFrom(MAZE, { x: 1, y: 1 })));
    expect(wreck).not.toBeNull();
    const { bow, stern } = wreck!;
    expect(MAZE[bow.y][bow.x]).toBe('#');
    expect(MAZE[stern.y][stern.x]).toBe('#');
    expect(Math.abs(stern.x - bow.x) + Math.abs(stern.y - bow.y)).toBe(1); // stern right of or below the bow
    expect(stern.x >= bow.x && stern.y >= bow.y).toBe(true);
    expect(near(bow, { x: 1, y: 1 }) && near(stern, { x: 1, y: 1 })).toBe(true);
  });

  it('prefers walls inside the maze to the outer wall', () => {
    const { bow, stern } = shipwreckOf(toScene(stateFrom(MAZE, { x: 1, y: 1 })))!;
    // (2,1)-(2,2) is the only inner pair within reach of the entrance at (1,1)
    expect([bow, stern]).toEqual([{ x: 2, y: 1 }, { x: 2, y: 2 }]);
  });

  it('lies along the way the diver first looks, not off to the side', () => {
    const rows = [
      '#######',
      '#S.##.#',
      '#.#...#',
      '#.#...#',
      '#.....#',
      '#######',
    ];
    // The first view from (1,1) looks down; (3,1)-(4,1) is off to the side, (2,2)-(2,3) lines the way ahead.
    expect(shipwreckOf(toScene(stateFrom(rows, { x: 1, y: 1 })))).toEqual({ bow: { x: 2, y: 2 }, stern: { x: 2, y: 3 } });
  });

  it('does not move as the hero explores', () => {
    const start = shipwreckOf(toScene(stateFrom(MAZE, { x: 1, y: 1 })));
    const later = shipwreckOf(toScene(stateFrom(MAZE, { x: 5, y: 3 }, 3)));
    expect(later).toEqual(start);
  });

  it('is null when no wall pair lies near the entrance, or there is no entrance in view', () => {
    expect(shipwreckOf(toScene(stateFrom(['.....', '..S..', '.....'], { x: 2, y: 1 })))).toBeNull();
    expect(shipwreckOf(toScene(stateFrom(['##', '..'], { x: 0, y: 1 })))).toBeNull();
  });
});
