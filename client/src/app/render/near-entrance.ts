import { PositionDto } from '../models';
import { startHeading } from './chase-controls';
import { Scene, cellAt } from './scene';

/**
 * Only cells this close to the entrance are used: with the default vision
 * radius (F2: 3) they are all revealed on turn 1 and stay known.
 */
export const NEAR_ENTRANCE = 3;
/** One-of-a-kind walls are wanted this many cells out from the entrance, along the first view. */
const AHEAD = 2;
const STEP = { DOWN: [0, 1], RIGHT: [1, 0], UP: [0, -1], LEFT: [-1, 0] } as const;

/**
 * What a rule for a one-of-a-kind wall (the shipwreck, TH21) may look at: the cells round the entrance, which are revealed
 * on the first turn and stay known, so a choice made from them never changes
 * as the player explores, in 2D or in 3D.
 */
export interface NearEntrance {
  entrance: PositionDto;
  /** True for cells within NEAR_ENTRANCE of the entrance. */
  near(x: number, y: number): boolean;
  /** True for a known, non-wall cell near the entrance (cells further out never count). */
  open(x: number, y: number): boolean;
  /** True for a cell in the maze's outer wall. */
  edge(x: number, y: number): boolean;
  /** The point AHEAD cells out from the entrance in the starting direction (where the 3D camera first looks). */
  ahead: { x: number; y: number };
}

/**
 * The surroundings of the entrance, for the rules above.
 *
 * @param scene the scene
 * @returns them, or null when the entrance is not in the scene
 */
export function nearEntrance(scene: Scene): NearEntrance | null {
  const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE') ?? null;
  if (!entrance) {
    return null;
  }
  const near = (x: number, y: number) => (x - entrance.x) ** 2 + (y - entrance.y) ** 2 <= NEAR_ENTRANCE ** 2;
  const [sx, sy] = STEP[startHeading(scene, entrance)];
  return {
    entrance: { x: entrance.x, y: entrance.y },
    near,
    open: (x, y) => {
      const c = cellAt(scene, x, y);
      return near(x, y) && c !== null && c.type !== 'WALL';
    },
    edge: (x, y) => x === 0 || y === 0 || x === scene.width - 1 || y === scene.height - 1,
    ahead: { x: entrance.x + sx * AHEAD, y: entrance.y + sy * AHEAD },
  };
}
