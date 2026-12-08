import { ThemePalette } from '../../theme/theme';
import { Scene, SceneCell } from '../scene';

/** Things carved into or hung on a wall face. A lamp also gets an animated flame. */
export type WallDecoration = 'lamp' | 'relief' | 'ankh' | 'niche';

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
   * Which decoration a wall cell carries on its visible face, if any. Fixed per
   * cell (a hash, not a random draw), so 2D and 3D decorate the same walls.
   *
   * @param cell a WALL cell
   * @returns the decoration, or null for a plain wall
   */
  decorationOf(cell: SceneCell): WallDecoration | null;

  /**
   * Draws a decoration into a w x h box on a wall face. The 2D view draws it on
   * the front face; the 3D view paints it into a decal texture.
   */
  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void;

  readonly palette: ThemePalette;
}
