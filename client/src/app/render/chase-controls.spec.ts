import { describe, expect, it } from 'vitest';
import { headingDegrees, startHeading, turned, worldDirection } from './chase-controls';
import { toScene } from './scene';
import { stateFrom } from './testing/state-builder';

describe('chase controls', () => {
  it('turns a quarter turn clockwise to the right and anticlockwise to the left', () => {
    expect(turned('UP', 'RIGHT')).toBe('RIGHT');
    expect(turned('RIGHT', 'RIGHT')).toBe('DOWN');
    expect(turned('UP', 'LEFT')).toBe('LEFT');
    expect(turned('LEFT', 'LEFT')).toBe('DOWN');
  });

  it('comes back to the start after four turns either way', () => {
    let h = turned(turned(turned(turned('DOWN', 'RIGHT'), 'RIGHT'), 'RIGHT'), 'RIGHT');
    expect(h).toBe('DOWN');
    h = turned(turned(turned(turned('DOWN', 'LEFT'), 'LEFT'), 'LEFT'), 'LEFT');
    expect(h).toBe('DOWN');
  });

  it('sends the heading for forward and its opposite for back', () => {
    expect(worldDirection('LEFT', 'FORWARD')).toBe('LEFT');
    expect(worldDirection('LEFT', 'BACK')).toBe('RIGHT');
    expect(worldDirection('UP', 'BACK')).toBe('DOWN');
  });

  it('starts facing the first open neighbour, not a wall', () => {
    // hero at (1,1): below is a wall, right is floor
    expect(startHeading(toScene(stateFrom(['####', '#S.#', '####'], { x: 1, y: 1 })))).toBe('RIGHT');
    // below is open: DOWN wins
    expect(startHeading(toScene(stateFrom(['###', '#S#', '#.#', '###'], { x: 1, y: 1 })))).toBe('DOWN');
  });

  it('starts facing down when nothing around is known and open', () => {
    expect(startHeading(toScene(stateFrom(['???', '?S?', '???'], { x: 1, y: 1 })))).toBe('DOWN');
  });

  it('can look out from another cell than the hero\'s', () => {
    const scene = toScene(stateFrom(['####', '#S.#', '#..#', '####'], { x: 2, y: 2 }));
    expect(startHeading(scene, { x: 1, y: 1 })).toBe('DOWN');
    expect(startHeading(scene, { x: 2, y: 1 })).toBe('DOWN');
    expect(startHeading(scene)).toBe('UP'); // from the hero at (2,2): down and right are walls
  });

  it('gives compass angles in the HUD convention (0 east, 90 north)', () => {
    expect(headingDegrees('RIGHT')).toBe(0);
    expect(headingDegrees('UP')).toBe(90);
    expect(headingDegrees('LEFT')).toBe(180);
    expect(headingDegrees('DOWN')).toBe(270);
  });
});
