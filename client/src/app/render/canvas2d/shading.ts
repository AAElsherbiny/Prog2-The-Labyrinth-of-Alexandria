import { alpha } from '../color';
import { Scene, SceneCell, isWall } from '../scene';

/**
 * Darkens a floor cell next to walls, so the walls seem to stand on it
 * (shared by every theme's painter).
 *
 * @param ctx the canvas
 * @param cell the floor-like cell being painted
 * @param px left edge in pixels
 * @param py top edge in pixels
 * @param t cell size in pixels
 * @param scene the scene, to see which neighbours are walls
 * @param dark the theme's darkest colour (palette.pit)
 */
export function contactShadows(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
                               scene: Scene, dark: string): void {
  const shadow = alpha(dark, 0.6);
  const clear = alpha(dark, 0);
  const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, shadow);
    g.addColorStop(1, clear);
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  };
  const d = t * 0.3;
  if (isWall(scene, cell.x, cell.y - 1)) edge(0, py, 0, py + d, px, py, t, d);
  if (isWall(scene, cell.x - 1, cell.y)) edge(px, 0, px + d * 0.6, 0, px, py, d * 0.6, t);
  if (isWall(scene, cell.x + 1, cell.y)) edge(px + t, 0, px + t - d * 0.6, 0, px + t - d * 0.6, py, d * 0.6, t);
}
