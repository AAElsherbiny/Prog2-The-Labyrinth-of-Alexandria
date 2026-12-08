import { CellType, GameStateDto, PositionDto } from '../../models';

/**
 * Builds a GameStateDto from a small text map for render tests.
 * '#' WALL, '.' FLOOR, 'S' ENTRANCE, 'E' EXIT, 'W' WELL, 'L' LOOPHOLE, '?' hidden.
 * Cells within `radius` (circle) of the hero are VISIBLE, the rest EXPLORED.
 *
 * @param rows the map, all rows the same length
 * @param hero the hero's cell
 * @param radius the vision radius to fake
 * @returns a state shaped exactly like the server's
 */
export function stateFrom(rows: string[], hero: PositionDto, radius = 3,
                          extra: Partial<GameStateDto> = {}): GameStateDto {
  const types: Record<string, CellType> = { '#': 'WALL', '.': 'FLOOR', S: 'ENTRANCE', E: 'EXIT', W: 'WELL', L: 'LOOPHOLE' };
  const cells = rows.flatMap((row, y) => [...row].map((ch, x) => {
    if (ch === '?') {
      return { x, y, visibility: 'HIDDEN' as const, type: null };
    }
    const lit = (x - hero.x) ** 2 + (y - hero.y) ** 2 <= radius * radius;
    return { x, y, visibility: lit ? 'VISIBLE' as const : 'EXPLORED' as const, type: types[ch] };
  }));
  return {
    gameId: 'g', playerName: 'p', mazeId: 'm', level: 'EASY', width: rows[0].length, height: rows.length,
    cells, hero, lives: 3, turn: 0, gemsCollected: 0, enemies: [], gems: [], status: 'RUNNING', score: null,
    ...extra,
  };
}
