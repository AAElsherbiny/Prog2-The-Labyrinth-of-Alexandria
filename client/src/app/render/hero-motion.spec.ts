import { describe, expect, it } from 'vitest';
import { HeroMotion } from './hero-motion';

describe('HeroMotion', () => {
  it('stands still on the first position it is given', () => {
    const m = new HeroMotion(200);
    m.moveTo({ x: 3, y: 4 }, 0);
    expect(m.poseAt(0)).toMatchObject({ x: 3, y: 4, moving: false, facing: 'DOWN' });
  });

  it('animates a one-cell step and faces the way it walks', () => {
    const m = new HeroMotion(200);
    m.moveTo({ x: 3, y: 4 }, 0);
    m.moveTo({ x: 4, y: 4 }, 1000);
    const half = m.poseAt(1100);
    expect(half.moving).toBe(true);
    expect(half.facing).toBe('RIGHT');
    expect(half.x).toBeGreaterThan(3);
    expect(half.x).toBeLessThan(4);
    expect(m.poseAt(1200)).toMatchObject({ x: 4, y: 4, moving: false, progress: 1 });
  });

  it('jumps without animating when the hero did not walk (loophole, life lost)', () => {
    const m = new HeroMotion(200);
    m.moveTo({ x: 3, y: 4 }, 0);
    m.moveTo({ x: 10, y: 1 }, 1000);
    expect(m.poseAt(1000)).toMatchObject({ x: 10, y: 1 });
    expect(m.poseAt(1000).facing).toBe('DOWN'); // a jump does not turn the hero
  });

  it('continues from where it is drawn when a new step arrives mid-step', () => {
    const m = new HeroMotion(200);
    m.moveTo({ x: 0, y: 0 }, 0);
    m.moveTo({ x: 0, y: 1 }, 1000);
    const mid = m.poseAt(1100);
    m.moveTo({ x: 0, y: 2 }, 1100);
    expect(m.poseAt(1100).y).toBeCloseTo(mid.y, 5);
    expect(m.poseAt(1300)).toMatchObject({ x: 0, y: 2, moving: false });
  });

  it('ignores a state that leaves the hero where he is (e.g. a HUD refresh)', () => {
    const m = new HeroMotion(200);
    m.moveTo({ x: 0, y: 0 }, 0);
    m.moveTo({ x: 1, y: 0 }, 1000);
    m.moveTo({ x: 1, y: 0 }, 1150);
    expect(m.poseAt(1200).progress).toBe(1); // the step was not restarted at 1150
  });

  it('never animates with reduced motion (step time 0)', () => {
    const m = new HeroMotion(0);
    m.moveTo({ x: 0, y: 0 }, 0);
    m.moveTo({ x: 1, y: 0 }, 10);
    expect(m.poseAt(10)).toMatchObject({ x: 1, y: 0, moving: false, facing: 'RIGHT' });
  });
});
