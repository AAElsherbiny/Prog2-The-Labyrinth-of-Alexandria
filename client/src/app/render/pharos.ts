import { startHeading } from './chase-controls';
import { Scene } from './scene';

/** Which side of the maze the lighthouse stands on. */
export type PharosSide = 'north' | 'south' | 'west' | 'east';

/** Where the Lighthouse of Pharos stands, outside the maze (TH12). */
export interface Pharos {
  side: PharosSide;
  /** Centre of the tower's foot, in cells (a cell x spans x..x+1); outside the maze. */
  x: number;
  y: number;
}

/**
 * How far outside the maze's edge the tower's centre stands, in cells (3D).
 * Far enough that, looking up at it, the whole tower fits in the view.
 */
export const PHAROS_GAP = 8;

const AHEAD: Record<string, PharosSide> = { DOWN: 'south', UP: 'north', LEFT: 'west', RIGHT: 'east' };

/**
 * Where the lighthouse stands in 3D (TH12): straight ahead of the hero when he
 * first arrives, beyond the maze's edge. The side is the starting direction
 * (`startHeading` from the entrance, where the 3D camera first looks), and
 * the tower stands in line with the entrance on that side. It takes no cells
 * and depends only on the entrance, its neighbours and the maze's size, all
 * known from the first turn, so it never moves.
 *
 * @param scene the scene
 * @returns where it stands, or null when the entrance is not in the scene
 */
export function pharosOf(scene: Scene): Pharos | null {
  const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE');
  if (!entrance) {
    return null;
  }
  const side = AHEAD[startHeading(scene, entrance)];
  switch (side) {
    case 'north': return { side, x: entrance.x + 0.5, y: -PHAROS_GAP };
    case 'south': return { side, x: entrance.x + 0.5, y: scene.height + PHAROS_GAP };
    case 'west': return { side, x: -PHAROS_GAP, y: entrance.y + 0.5 };
    default: return { side, x: scene.width + PHAROS_GAP, y: entrance.y + 0.5 };
  }
}

/**
 * Which side the 2D view draws the tower on: the 3D side, unless that is the
 * south. In the 3/4 view a tall tower south of the maze would rise up over its
 * bottom rows, so then the side nearest the entrance of north, west and east
 * is used instead (ties north, then west).
 *
 * @param scene the scene
 * @returns the side, or null when the entrance is not in the scene
 */
export function pharosSide2d(scene: Scene): Exclude<PharosSide, 'south'> | null {
  const at = pharosOf(scene);
  const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE');
  if (!at || !entrance) {
    return null;
  }
  if (at.side !== 'south') {
    return at.side;
  }
  const options: [Exclude<PharosSide, 'south'>, number][] = [
    ['north', entrance.y],
    ['west', entrance.x],
    ['east', scene.width - 1 - entrance.x],
  ];
  return options.reduce((best, o) => (o[1] < best[1] ? o : best))[0];
}
