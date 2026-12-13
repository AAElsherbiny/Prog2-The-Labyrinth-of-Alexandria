/**
 * Angles for the HUD compass, as CSS rotations: degrees clockwise from
 * "straight up on the screen".
 *
 * The server sends the bearing to the nearest exit in the maths convention of
 * D9 (0 = east, 90 = north, counter-clockwise). "Up on the screen" is north in
 * the 2D view, and the camera's heading in the 3D view. A direction with angle
 * `a` then appears `view - a` degrees clockwise from up, where `view` is the
 * angle that points up. This one rule turns both the needle (towards the exit)
 * and the rose (so its N points to the real north).
 */
export interface CompassAngles {
  /** Rotation of the rose (letters N/E/S/W and the degree ring). 0 in 2D. */
  rose: number;
  /** Rotation of the needle towards the exit; null when the hero stands on an exit. */
  needle: number | null;
}

/**
 * Computes the compass rotations.
 *
 * @param bearingDegrees bearing to the nearest exit from HudDto (0 = east, 90 = north)
 * @param onExit true when HudDto.bearing is null (D9: the hero is on an exit)
 * @param upDegrees the compass angle that points up on screen: 90 (north) in 2D,
 *                  HeadingService.degrees() in 3D
 * @returns the rose and needle rotations, clockwise degrees
 */
export function compassAngles(bearingDegrees: number, onExit: boolean, upDegrees: number): CompassAngles {
  return {
    rose: normalise(upDegrees - 90),
    needle: onExit ? null : normalise(upDegrees - bearingDegrees),
  };
}

/**
 * Picks, among all angles equal to `next` modulo 360, the one nearest to
 * `previous`, so a CSS transition turns the short way (350° → 10° turns 20°,
 * not 340° backwards).
 *
 * @param previous the angle shown now, unbounded
 * @param next the new angle, any range
 * @returns an angle equal to `next` (mod 360) within 180° of `previous`
 */
export function nearestTurn(previous: number, next: number): number {
  const delta = ((((next - previous) % 360) + 540) % 360) - 180;
  return previous + delta;
}

/** Brings an angle into [0, 360). */
function normalise(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Plain words for the eight bearings, for screen readers. */
export const BEARING_WORDS: Record<string, string> = {
  N: 'north', NE: 'north-east', E: 'east', SE: 'south-east',
  S: 'south', SW: 'south-west', W: 'west', NW: 'north-west',
};
