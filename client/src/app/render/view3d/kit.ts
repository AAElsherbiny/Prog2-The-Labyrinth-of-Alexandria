import type { Secret } from '../secret';
import { Material, Object3D, Sprite, Vector3 } from 'three';
import { WallStyle } from '../canvas2d/tile-painter';
import { Scene, SceneCell } from '../scene';

/** Wall height in cells (every theme). */
export const WALL_H = 1.0;

/** An oil lamp or candle: its flame flickers, and the nearest ones get a real light. */
export interface Lamp {
  flame: Sprite;
  /** Where its light goes, a little in front of the flame. */
  position: Vector3;
  /** Fixed per lamp, so lamps do not flicker in step. */
  phase: number;
}

/** Something a kit built for one cell. */
/** A landmark outside the maze; `top` is the point the camera looks up at when the hero faces it. */
export interface Landmark3D extends Piece {
  top: { x: number; y: number; z: number };
}

export interface Piece {
  object: Object3D;
  /** Called every frame while the piece is shown (vortex swirl, wisps...). */
  animate?: (time: number, motion: boolean) => void;
  lamps?: Lamp[];
}

/**
 * One theme's 3D look (TH20): its floor, its walls in each style, the props on
 * special cells, and its gem. The renderer does everything else (camera,
 * lights, fog, characters, decals, see-through walls) the same for every theme.
 * Pattern: Strategy, one kit per theme, chosen by kitFor() (Factory).
 *
 * Wall styles come from the theme's 2D painter (`TilePainter.wallStyle`), so 2D
 * and 3D always agree. Every piece is built from simple geometry, as the
 * original 3D brief asked ("recreatable in Three.js").
 */
export interface ThemeKit3D {
  /** Material of one floor tile. */
  readonly floor: Material;

  /**
   * Materials for a full-height wall block of this style, in BoxGeometry face
   * order (+x, -x, +y top, -y, +z, -z).
   *
   * @param style a style that is not furniture
   * @param seeThrough true for walls between the hero and the camera
   */
  wallMaterials(style: WallStyle, seeThrough: boolean): Material[];

  /**
   * Builds a furniture style (statue, pillar, desk, fallen shelf) standing on the
   * cell. The renderer lays a floor tile under it. Centred on (0, 0, 0); the
   * renderer moves it.
   *
   * @param seeThrough true when it stands between the hero and the camera: tall
   *                   pieces should then use see-through materials, like walls
   */
  furniture(style: WallStyle, cell: SceneCell, scene: Scene, seeThrough: boolean): Piece;

  /** Props for the special floor cells, centred on (0, 0, 0). */
  well(cell: SceneCell, scene: Scene): Piece;
  loophole(cell: SceneCell, scene: Scene): Piece;
  entrance(cell: SceneCell, scene: Scene): Piece;
  exit(cell: SceneCell, scene: Scene): Piece;

  /** A small thing lying on an ordinary floor cell, or null. */
  floorDetail(cell: SceneCell): Piece | null;

  /**
   * Optional: something growing on or round a block wall (coral on top, algae
   * fronds, fish circling a hole), placed at the cell's centre on the floor.
   * Not asked for walls that are see-through at the moment.
   */
  wallExtras?(style: WallStyle, cell: SceneCell, scene: Scene): Piece | null;

  /**
   * Optional: something standing outside the maze (the lighthouse, TH12),
   * already placed in world coordinates (1 unit = 1 cell, x east, z south).
   *
   * @returns it, or null when there is none for this scene
   */
  landmark?(scene: Scene): Landmark3D | null;

  /**
   * Story mode's secret in this theme (EG1 to EG3), placed at its cell's
   * centre: the odd book, the cartouche on a plinth, or the coin stack.
   *
   * @param secret the secret, with whether it was found
   * @param cell its cell
   * @returns the piece, or null if this theme has no secret
   */
  secret?(secret: Secret, cell: SceneCell, scene: Scene): Piece | null;

  /** One gem, centred at its own origin. */
  gem(): Object3D;

  /** Frees the kit's textures and materials. */
  dispose(): void;
}
