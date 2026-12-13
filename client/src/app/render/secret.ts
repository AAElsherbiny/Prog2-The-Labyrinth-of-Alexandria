import { TilePainter } from './canvas2d/tile-painter';
import { Scene, SceneCell, cellAt, cellNoise } from './scene';

/**
 * The hidden things of story mode (EG1 to EG4):
 * - 'shelf': a bookshelf in the Lost Library with one old book sticking out.
 * - 'plinth': a catacomb statue whose plinth carries a cartouche of the team's names.
 * - 'coins': a toppling stack of gold coins on the sea bed of the Sunken Alexandria.
 */
export type SecretKind = 'shelf' | 'plinth' | 'coins';

/** Where a secret is, and whether it has been found in this game. */
export interface Secret {
  kind: SecretKind;
  x: number;
  y: number;
  /** Once found the book is pulled out, the cartouche lit, the coins spilled. */
  found: boolean;
}

/** How far from the entrance (steps along rows and columns) a secret must be. */
export const SECRET_DISTANCE: Record<SecretKind, number> = { shelf: 5, plinth: 4, coins: 6 };
/** Share of the right kind of cells that may hold the secret; the first one seen does. */
const SECRET_SHARE: Record<SecretKind, number> = { shelf: 0.3, plinth: 1, coins: 0.2 };
const SALT = 501;

/**
 * Whether a known cell could hold a secret of this kind. A wall secret (shelf,
 * plinth) must show its face to the south (the cell below is known and open),
 * so it can be seen in the 2D view as well as in 3D (the secret statue is
 * turned to face south in 3D); the coins lie on plain
 * floor. Every secret keeps its distance from the entrance, and a hash of the
 * position thins the candidates so the secret is not always the first one met.
 *
 * @param kind the secret wanted
 * @param cell a known cell
 * @param scene the scene it belongs to
 * @param painter the theme's painter, for the wall's style
 * @param entrance the entrance cell
 * @return true if the secret may be here
 */
export function canHold(kind: SecretKind, cell: SceneCell, scene: Scene, painter: TilePainter,
                        entrance: SceneCell): boolean {
  const far = Math.abs(cell.x - entrance.x) + Math.abs(cell.y - entrance.y) >= SECRET_DISTANCE[kind];
  if (!far || cellNoise(cell.x, cell.y, SALT) >= SECRET_SHARE[kind]) {
    return false;
  }
  if (kind === 'coins') {
    return cell.type === 'FLOOR';
  }
  const below = cellAt(scene, cell.x, cell.y + 1);
  if (cell.type !== 'WALL' || !below || below.type === 'WALL') {
    return false;
  }
  return painter.wallStyle(cell, scene) === (kind === 'shelf' ? 'shelf' : 'statue');
}

/**
 * Picks where a secret is (EG1). The client cannot see the whole maze (fog,
 * F1), so the secret is the first fitting cell the player has seen; among
 * several seen at once, the one with the lowest hash. Once picked it is kept
 * (`previous`) for the rest of the game, restarts included, so it never moves.
 *
 * @param kind the secret wanted
 * @param scene the latest scene
 * @param painter the theme's painter
 * @param previous the secret already picked for this game, or null
 * @return the secret, or null if no fitting cell has been seen yet
 */
export function pickSecret(kind: SecretKind, scene: Scene, painter: TilePainter, previous: Secret | null): Secret | null {
  if (previous && previous.kind === kind) {
    return previous;
  }
  const entrance = scene.cells.find((c): c is SceneCell => c?.type === 'ENTRANCE');
  if (!entrance) {
    return null;
  }
  let best: SceneCell | null = null;
  for (const cell of scene.cells) {
    if (cell && canHold(kind, cell, scene, painter, entrance)
        && (!best || cellNoise(cell.x, cell.y, SALT) < cellNoise(best.x, best.y, SALT))) {
      best = cell;
    }
  }
  return best ? { kind, x: best.x, y: best.y, found: false } : null;
}
