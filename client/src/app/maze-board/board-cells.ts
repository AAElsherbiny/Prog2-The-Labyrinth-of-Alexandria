import { CellDto, GameStateDto } from '../models';

/** What is drawn on top of a cell: at most one thing per cell, or nothing. */
export type Occupant = 'hero' | 'enemy' | 'gem' | null;

/** One square of the board, ready for the template to draw. */
export interface BoardCell {
  /** "x,y": unique and stable, so Angular can reuse the same element for the same cell. */
  key: string;
  /** CSS classes, for example "cell visible floor", or "cell hidden" for a cell never seen. */
  classes: string;
  /** What stands on this cell, as listed by the server. */
  occupant: Occupant;
}

const keyOf = (x: number, y: number): string => `${x},${y}`;

/**
 * Turns the server's state into the squares the board draws, in the same row-by-row order.
 *
 * This only decides how to draw what the server sent. The server already applied the fog: a
 * hidden cell arrives with no type, and enemies and gems on cells the player cannot see are not
 * in the lists. No game rule and no fog rule lives here.
 *
 * When two things share a cell, the hero is drawn over an enemy and an enemy over a gem.
 *
 * @param state the game state received from the server
 * @returns one entry per cell of {@code state.cells}, in the same order
 */
export function buildBoardCells(state: GameStateDto): BoardCell[] {
  const enemies = new Set(state.enemies.map(p => keyOf(p.x, p.y)));
  const gems = new Set(state.gems.map(p => keyOf(p.x, p.y)));
  const hero = keyOf(state.hero.x, state.hero.y);

  return state.cells.map(cell => {
    const key = keyOf(cell.x, cell.y);
    let occupant: Occupant = null;
    if (key === hero) {
      occupant = 'hero';
    } else if (enemies.has(key)) {
      occupant = 'enemy';
    } else if (gems.has(key)) {
      occupant = 'gem';
    }
    return { key, classes: cellClasses(cell), occupant };
  });
}

/** "cell", then the visibility, then the terrain type when the server sent one. */
function cellClasses(cell: CellDto): string {
  const visibility = cell.visibility.toLowerCase();
  return cell.type === null ? `cell ${visibility}` : `cell ${visibility} ${cell.type.toLowerCase()}`;
}