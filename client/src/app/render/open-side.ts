import { Scene, SceneCell, cellAt } from './scene';

/** A neighbour's offset, [dx, dy]: south [0, 1], east [1, 0], north [0, -1], west [-1, 0]. */
export type Side = readonly [number, number];

/** Neighbours in the order that breaks ties: south, east, north, west. */
const SIDES: readonly Side[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];

/**
 * The open neighbour a piece in this cell should face: of the neighbours
 * known to be open, the one nearest the entrance (where the player most
 * likely comes from); ties go south, east, north, west. No Three.js here, so
 * the 2D view and story mode can use it too.
 *
 * @param cell the cell
 * @param scene the scene, to see which neighbours are known and open
 * @return the side, or null if no neighbour is known to be open
 */
export function openSide(cell: SceneCell, scene: Scene): Side | null {
  const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE');
  let best: Side | null = null;
  let nearest = Infinity;
  for (const side of SIDES) {
    const n = cellAt(scene, cell.x + side[0], cell.y + side[1]);
    if (n === null || n.type === 'WALL') continue;
    const d = entrance ? (n.x - entrance.x) ** 2 + (n.y - entrance.y) ** 2 : 0;
    if (d < nearest) {
      nearest = d;
      best = side;
    }
  }
  return best;
}
