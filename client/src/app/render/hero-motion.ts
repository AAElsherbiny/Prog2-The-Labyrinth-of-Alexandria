import { Direction, PositionDto } from '../models';
import { stepDirection } from './scene';

/** Where to draw the hero at one moment. */
export interface HeroPose {
  /** Position in cells; fractional while walking between two cells. */
  x: number;
  y: number;
  facing: Direction;
  /** true while a step is being animated. */
  moving: boolean;
  /** 0..1 progress of the step (1 when standing). */
  progress: number;
}

/**
 * Turns the hero's cell from each server answer into a smooth pose over time.
 * A one-cell step is animated; any other change (loophole, back to the
 * entrance, restart) is shown at once, because the hero did not walk there.
 *
 * It takes the time as a parameter instead of reading a clock, so tests can
 * drive it frame by frame.
 */
export class HeroMotion {
  private from: PositionDto | null = null;
  private to: PositionDto | null = null;
  private startedAt = 0;
  private facing: Direction = 'DOWN';

  /**
   * @param stepMs how long one step takes; 0 disables the animation (reduced motion)
   */
  constructor(private readonly stepMs: number) {}

  /**
   * Tells the tracker where the server now puts the hero.
   *
   * @param cell the hero's cell from the latest state
   * @param now the current time in ms (performance.now() in the browser)
   */
  moveTo(cell: PositionDto, now: number): void {
    if (this.to && this.to.x === cell.x && this.to.y === cell.y) {
      return;
    }
    const step = this.to ? stepDirection(this.to, cell) : null;
    if (step) {
      this.facing = step;
      this.from = this.poseAt(now);
      this.startedAt = now;
    } else {
      // Not a walk: appear there at once, with the step already finished.
      this.from = cell;
      this.startedAt = now - this.stepMs;
    }
    this.to = cell;
  }

  /**
   * The pose to draw now.
   *
   * @param now the current time in ms
   * @returns the pose; before the first moveTo, the hero stands at (0, 0)
   */
  poseAt(now: number): HeroPose {
    const to = this.to ?? { x: 0, y: 0 };
    const from = this.from ?? to;
    const t = this.stepMs <= 0 ? 1 : Math.min(1, Math.max(0, (now - this.startedAt) / this.stepMs));
    const e = t * (2 - t); // ease-out: fast start, gentle stop
    return {
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      facing: this.facing,
      moving: t < 1,
      progress: t,
    };
  }
}
