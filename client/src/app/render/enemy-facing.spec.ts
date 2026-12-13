import { describe, expect, it } from 'vitest';
import { facingOf } from './enemy-facing';

describe('facingOf', () => {
  it('faces the direction of the only enemy one step away', () => {
    expect(facingOf([{ x: 5, y: 4 }], [{ x: 5, y: 5 }], ['DOWN'])).toEqual(['UP']);
  });

  it('keeps the old facing when the enemy stayed put', () => {
    expect(facingOf([{ x: 5, y: 5 }], [{ x: 5, y: 5 }], ['LEFT'])).toEqual(['LEFT']);
  });

  it('faces down when it cannot tell which enemy moved', () => {
    // two previous enemies could have stepped onto (5,5)
    expect(facingOf([{ x: 5, y: 5 }], [{ x: 4, y: 5 }, { x: 6, y: 5 }], ['DOWN', 'DOWN'])).toEqual(['DOWN']);
  });

  it('faces down for an enemy that just came into view', () => {
    expect(facingOf([{ x: 1, y: 1 }], [], [])).toEqual(['DOWN']);
  });
});
