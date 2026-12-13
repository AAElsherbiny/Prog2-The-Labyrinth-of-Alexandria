import { Direction, PositionDto } from '../models';
import { Scene, cellAt } from './scene';

/**
 * Relative controls for the 3D third-person view (DECISIONS TH17).
 *
 * The camera looks the way the hero faces (the "heading"). The player presses
 * forward, back, turn left or turn right; these helpers turn that into the
 * plain UP/DOWN/LEFT/RIGHT the server expects. Turning only changes the view:
 * it sends nothing and uses no turn. No rule is decided here (D8): the server
 * still accepts or rejects the move exactly as before.
 */

/** The four directions clockwise, seen from above (y grows downward, so UP is north). */
const CLOCKWISE: readonly Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

/** Which way to turn. */
export type Side = 'LEFT' | 'RIGHT';
/** Which way to step, relative to the heading. */
export type Step = 'FORWARD' | 'BACK';

/**
 * The heading after a quarter turn.
 *
 * @param heading where the camera looks now
 * @param side LEFT turns anticlockwise, RIGHT clockwise
 * @returns the new heading
 */
export function turned(heading: Direction, side: Side): Direction {
  const i = CLOCKWISE.indexOf(heading);
  return CLOCKWISE[(i + (side === 'RIGHT' ? 1 : 3)) % 4];
}

/**
 * The map direction of a relative step.
 *
 * @param heading where the camera looks
 * @param step FORWARD keeps the heading, BACK is its opposite
 * @returns the direction to send to the server
 */
export function worldDirection(heading: Direction, step: Step): Direction {
  const i = CLOCKWISE.indexOf(heading);
  return step === 'FORWARD' ? heading : CLOCKWISE[(i + 2) % 4];
}

/**
 * A sensible first heading: towards the first open neighbour of the hero
 * (in the order DOWN, RIGHT, UP, LEFT), so the view does not start facing a
 * wall. Only cells the player can see count.
 *
 * @param scene the first scene of a game
 * @param from the cell to look out from; the hero's cell unless given
 *        (the shipwreck uses the entrance, TH21)
 * @returns the heading to start with; DOWN if every known neighbour is a wall
 */
export function startHeading(scene: Scene, from: PositionDto = scene.hero): Direction {
  const steps: [Direction, number, number][] = [['DOWN', 0, 1], ['RIGHT', 1, 0], ['UP', 0, -1], ['LEFT', -1, 0]];
  for (const [dir, dx, dy] of steps) {
    const cell = cellAt(scene, from.x + dx, from.y + dy);
    if (cell && cell.type !== 'WALL') {
      return dir;
    }
  }
  return 'DOWN';
}

/**
 * A heading as a compass angle in the HUD's convention (D9: 0 = east, 90 = north),
 * so the HUD can turn its arrow relative to the view.
 *
 * @param heading where the camera looks
 * @returns 0, 90, 180 or 270
 */
export function headingDegrees(heading: Direction): number {
  return { RIGHT: 0, UP: 90, LEFT: 180, DOWN: 270 }[heading];
}
