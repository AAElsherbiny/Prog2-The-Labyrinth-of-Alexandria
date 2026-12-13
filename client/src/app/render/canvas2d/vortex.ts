import { alpha } from '../color';
import { cellNoise } from '../scene';

/** Colours of a loophole vortex, from the theme palette. */
export interface VortexColours {
  /** The black at the centre and in the shadow round it (palette.pit). */
  core: string;
  /** The swirling arms (palette.loophole). */
  swirl: string;
  /** Thin pale echoes of the arms (palette.loopholeGlow). */
  edge: string;
}

/**
 * A loophole in the 2D view (TH19): coloured spiral arms turning round a small
 * black centre that they seem to fall into, over a soft shadow on the floor.
 * Nothing in it has a hard edge, and unlike a well it has no rim and it moves.
 * Drawn every frame, after the terrain, centred on the cell.
 *
 * @param ctx the canvas
 * @param px left edge of the cell
 * @param py top edge of the cell
 * @param t cell size in pixels
 * @param x the cell's column (for a fixed per-cell phase)
 * @param y the cell's row
 * @param time ms since the renderer started
 * @param motion false with reduced motion: a still vortex
 * @param c the colours
 */
export function drawVortex(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, x: number, y: number,
                           time: number, motion: boolean, c: VortexColours): void {
  const cx = px + t / 2;
  const cy = py + t / 2;
  const squash = 0.8; // the 3/4 view sees the floor a little from the side
  const phase = cellNoise(x, y, 80) * Math.PI * 2;
  const spin = motion ? time / 900 + phase : phase;
  const breathe = motion ? 1 + 0.06 * Math.sin(time / 700 + phase) : 1;

  // 1. A soft shadow on the floor, fading out with no edge.
  const seep = ctx.createRadialGradient(cx, cy, 0, cx, cy, t * 0.6 * breathe);
  seep.addColorStop(0, alpha(c.core, 0.65));
  seep.addColorStop(1, alpha(c.core, 0));
  ctx.fillStyle = seep;
  ctx.beginPath();
  ctx.ellipse(cx, cy, t * 0.6 * breathe, t * 0.6 * breathe * squash, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Three spiral arms turning inwards, plus thin pale echoes of them.
  ctx.lineCap = 'round';
  for (const [width, colour, offset, strength] of [
    [0.045, c.swirl, 0, 0.9], [0.016, c.edge, 0.35, 0.3],
  ] as const) {
    ctx.strokeStyle = alpha(colour, strength);
    ctx.lineWidth = Math.max(1, t * width);
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const theta = (s / 24) * Math.PI * 2.2;
        const r = t * (0.03 + 0.27 * (s / 24));
        const ang = theta + spin + offset + (arm * Math.PI * 2) / 3;
        const xx = cx + Math.cos(ang) * r;
        const yy = cy + Math.sin(ang) * r * squash;
        if (s === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }

  // 3. A small black centre, soft at its edge, that the arms vanish into.
  const centre = ctx.createRadialGradient(cx, cy, 0, cx, cy, t * 0.15);
  centre.addColorStop(0, c.core);
  centre.addColorStop(0.5, alpha(c.core, 0.85));
  centre.addColorStop(1, alpha(c.core, 0));
  ctx.fillStyle = centre;
  ctx.beginPath();
  ctx.ellipse(cx, cy, t * 0.15, t * 0.15 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
}
