import type { Secret } from '../secret';
import { ThemePalette } from '../../theme/theme';
import { Scene, SceneCell } from '../scene';

/** Things carved into or hung on a wall face. A lamp also gets an animated flame. */
export type WallDecoration =
  | 'lamp' | 'winged-disk' | 'niche'                           // catacombs (lamp also library)
  | Painting | 'ladder'                                          // library
  | 'brazier';                                                   // lighthouse

/** The library's framed pieces: old scientific drawings (a world map, an astrolabe, a temple elevation, a star chart). */
export type Painting = 'world-map' | 'astrolabe' | 'temple-plan' | 'star-chart';

/**
 * What a wall cell looks like (TH18). Still a WALL to the rules: only the art
 * changes. Block styles are full-height walls with a look; furniture styles
 * stand on the floor instead (the floor shows round them), but the cell stays blocked.
 *
 * Catacombs: 'stone' (plain), 'apis' and 'offering' (carved relief walls),
 * 'mural' (painted burial niche), and long carved processions running across
 * 2 or 3 neighbouring walls: 'frieze2a'/'frieze2b', 'frieze3a'/'frieze3b'/
 * 'frieze3c' (one slice each, left to right); furniture 'statue', 'pillar'
 * (3D only; 2D draws them as plain stone).
 * Library: 'shelf', 'scrolls', 'panel', 'charred'; furniture 'desk', 'fallen'.
 * Sunken city: 'ruin' (algae-covered stone), 'holed' (broken open, fish inside),
 * 'coral'; furniture 'column', 'chest', and the one shipwreck, 'ship-bow' and
 * 'ship-stern' (two cells, drawn once from the bow).
 * Lighthouse: 'limestone' (plain), 'window' (a slit onto the moonlit sea, outer
 * walls only), 'arch' (a bricked-up arch); furniture (3D only; 2D draws them
 * as plain limestone) 'firewood', 'hoist', 'ropes', 'stairs'.
 */
export type WallStyle =
  | 'stone' | 'apis' | 'offering' | 'mural' | 'statue' | 'pillar'
  | 'frieze2a' | 'frieze2b' | 'frieze3a' | 'frieze3b' | 'frieze3c'
  | 'shelf' | 'scrolls' | 'panel' | 'charred' | 'desk' | 'fallen'
  | 'ruin' | 'holed' | 'coral' | 'column' | 'chest' | 'ship-bow' | 'ship-stern'
  | 'limestone' | 'window' | 'arch' | 'firewood' | 'hoist' | 'ropes' | 'stairs';

/** Styles drawn as furniture standing on the floor, not as a full block. */
export const FURNITURE: ReadonlySet<WallStyle> = new Set<WallStyle>(
  ['statue', 'pillar', 'desk', 'fallen', 'column', 'chest', 'ship-bow', 'ship-stern',
    'firewood', 'hoist', 'ropes', 'stairs']);

/**
 * Something drawn outside the maze in the 2D view (the lighthouse, TH12). It
 * takes no cells; the camera may move far enough to show it.
 */
export interface Landmark2D {
  /** The area it covers, in cells (it may lie outside 0..width, 0..height). */
  bounds: { x0: number; y0: number; x1: number; y1: number };
  /**
   * Draws it, after the darkness (it carries its own light).
   *
   * @param ctx the canvas, already moved by the camera (maze pixels)
   * @param t cell size in pixels
   * @param view the visible area, in maze pixels (for effects that cover the view)
   */
  draw(ctx: CanvasRenderingContext2D, t: number, time: number, motion: boolean,
       view: { x: number; y: number; w: number; h: number }): void;
}

/**
 * Paints one theme's terrain in the 2D view: one method per cell type, plus
 * the animated bits (lamps, glows) that are redrawn every frame.
 *
 * Every method draws one cell whose top-left corner is (px, py) and whose side
 * is t pixels. Pattern: Strategy, one painter per theme (painter-registry.ts).
 */
export interface TilePainter {
  floor(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;
  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;
  well(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;
  loophole(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;
  entrance(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;
  exit(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void;

  /**
   * Draws what moves on terrain cells (lamp flames, loophole and exit glow).
   *
   * @param time ms since the renderer started, for flicker and pulses
   * @param motion false when the user asked for reduced motion
   */
  animated(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
           scene: Scene, time: number, motion: boolean): void;

  /** Draws one gem centred in the cell. */
  gem(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, time: number, motion: boolean): void;

  /**
   * Which style a wall cell has. Fixed per cell: a hash of its position, or (the
   * shipwreck) of cells that are always known from the first turn, never of what
   * the player has seen since, so a wall never changes as the maze is explored,
   * and 2D and 3D agree.
   *
   * @param cell a WALL cell
   * @param scene the scene (only the sunken city's shipwreck looks at it)
   * @returns its style
   */
  wallStyle(cell: SceneCell, scene: Scene): WallStyle;

  /**
   * Which decoration a wall cell carries on its visible face, if any. Fixed per
   * cell (a hash, not a random draw), so 2D and 3D decorate the same walls.
   *
   * @param cell a WALL cell
   * @param scene the scene, passed on to wallStyle
   * @returns the decoration, or null for a plain wall
   */
  decorationOf(cell: SceneCell, scene: Scene): WallDecoration | null;

  /**
   * Draws a decoration into a w x h box on a wall face. The 2D view draws it on
   * the front face; the 3D view paints it into a decal texture.
   */
  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void;

  readonly palette: ThemePalette;

  /**
   * Optional: something standing outside the maze (the lighthouse's tower).
   *
   * @returns it, or null when there is none for this scene
   */
  landmark?(scene: Scene): Landmark2D | null;

  /**
   * Draws this theme's story-mode secret (EG1 to EG3) over its cell, after the
   * cell itself. Only the library (odd book), catacombs (cartouche) and sunken
   * city (coins) have one.
   *
   * @param secret the secret, with whether it has been found
   * @param cell its cell
   */
  secret?(ctx: CanvasRenderingContext2D, secret: Secret, cell: SceneCell, px: number, py: number, t: number,
          scene: Scene): void;
}
