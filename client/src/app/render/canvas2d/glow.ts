import { alpha } from '../color';

/**
 * Adds a soft round glow.
 *
 * @param ctx the canvas
 * @param x centre x
 * @param y centre y
 * @param r radius in pixels
 * @param color #rrggbb
 * @param strength alpha at the centre
 */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string,
                     strength: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, strength));
  g.addColorStop(1, alpha(color, 0));
  const previous = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = previous;
}
