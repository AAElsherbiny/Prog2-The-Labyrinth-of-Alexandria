import type { Secret } from './secret';
import { CellType, Direction, GameStateDto, PositionDto } from '../models';

/** A cell the player knows about. Hidden cells are not SceneCells (they are null). */
export interface SceneCell {
  x: number;
  y: number;
  type: CellType;
  /** true when the lantern lights it now (server: VISIBLE); false when only remembered (EXPLORED). */
  lit: boolean;
}

/**
 * Everything a renderer needs, derived from one GameStateDto and nothing else.
 * The renderers draw this; they never look at the DTO themselves, and nothing
 * here decides a rule (D8): visibility, enemies and gems are exactly as sent.
 */
export interface Scene {
  width: number;
  height: number;
  /** Row-major, width * height entries; null where the server sent HIDDEN. */
  cells: (SceneCell | null)[];
  hero: PositionDto;
  enemies: PositionDto[];
  gems: PositionDto[];
  /**
   * Radius of the lantern light in cells, read from the cells the server marked
   * VISIBLE (the farthest one from the hero). The client keeps no copy of the
   * vision radius, so changing labyrinth.vision-radius needs no client change.
   */
  lanternRadius: number;
  status: GameStateDto['status'];
  /** A story-mode secret to draw (EG1), set by the maze view; absent everywhere else. */
  secret?: Secret | null;
}

/**
 * Builds the scene for one game state.
 *
 * @param state the state exactly as the server sent it
 * @returns the scene; cells marked HIDDEN (or with a null type) become null
 */
export function toScene(state: GameStateDto): Scene {
  const cells: (SceneCell | null)[] = new Array(state.width * state.height).fill(null);
  let farthest = 0;
  for (const c of state.cells) {
    if (c.visibility === 'HIDDEN' || c.type === null) {
      continue;
    }
    const lit = c.visibility === 'VISIBLE';
    cells[c.y * state.width + c.x] = { x: c.x, y: c.y, type: c.type, lit };
    if (lit) {
      farthest = Math.max(farthest, Math.hypot(c.x - state.hero.x, c.y - state.hero.y));
    }
  }
  return {
    width: state.width,
    height: state.height,
    cells,
    hero: state.hero,
    enemies: state.enemies,
    gems: state.gems,
    lanternRadius: farthest,
    status: state.status,
  };
}

/**
 * Looks up a cell.
 *
 * @param scene the scene
 * @param x column, may be outside the grid
 * @param y row, may be outside the grid
 * @returns the cell, or null if it is hidden or outside the grid
 */
export function cellAt(scene: Scene, x: number, y: number): SceneCell | null {
  if (x < 0 || y < 0 || x >= scene.width || y >= scene.height) {
    return null;
  }
  return scene.cells[y * scene.width + x];
}

/**
 * Tells whether a position holds a known wall. Hidden and off-grid cells are
 * not known walls, so nothing is drawn about them.
 *
 * @param scene the scene
 * @param x column
 * @param y row
 * @returns true only for a cell the player has seen and that is a WALL
 */
export function isWall(scene: Scene, x: number, y: number): boolean {
  return cellAt(scene, x, y)?.type === 'WALL';
}

/**
 * A fixed pseudo-random number for a cell, used to vary tiles (cracks, niches,
 * lamps). It is a hash, not a random draw: the same maze always looks the same,
 * and there is no Math.random() anywhere (project rule).
 *
 * @param x column
 * @param y row
 * @param salt separates independent choices for the same cell
 * @returns a number in [0, 1)
 */
export function cellNoise(x: number, y: number, salt = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * The direction of a one-cell step, used to turn the hero. A jump of more than
 * one cell (loophole, back to the entrance) is not a step.
 *
 * @param from the previous cell
 * @param to the new cell
 * @returns the direction, or null if the move is not a single orthogonal step
 */
export function stepDirection(from: PositionDto, to: PositionDto): Direction | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) {
    return null;
  }
  if (dx === 1) return 'RIGHT';
  if (dx === -1) return 'LEFT';
  return dy === 1 ? 'DOWN' : 'UP';
}

/** Sprite sheet row for each facing (sheets are down, left, right, up). */
export const SPRITE_ROW: Record<Direction, number> = { DOWN: 0, LEFT: 1, RIGHT: 2, UP: 3 };
