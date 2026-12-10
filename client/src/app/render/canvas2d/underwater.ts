import { ThemeDefinition } from '../../theme/theme';
import { alpha } from '../color';
import { Scene, cellNoise } from '../scene';

/** One cell in this many (known, open) is a vent that bubbles. */
const VENT_BELOW = 0.06;
const BURST_MS = 1400;
const RISE_MS = 2000;

/**
 * The 2D view's water (TH22), drawn after the characters and before the
 * darkness: light from the surface rippling on the lit floor, bubbles rising
 * from the diver's helmet and from vents in the sea bed, and particles drifting
 * through the water. (The blue tint is laid over everything afterwards.)
 * Positions come from hashes and the clock: no Math.random().
 *
 * @param ctx the canvas, already moved by the camera (maze pixels)
 * @param cam the camera's top-left, in maze pixels
 * @param hero the hero's centre, in maze pixels
 * @param t cell size in pixels
 */
export function drawUnderwater(ctx: CanvasRenderingContext2D, scene: Scene, cam: { x: number; y: number },
                               hero: { x: number; y: number }, t: number, viewW: number, viewH: number,
                               time: number, motion: boolean, theme: ThemeDefinition): void {
  const p = theme.palette;
  // 1. Caustics: wavy bright lines near the hero, moving slowly.
  const r = (scene.lanternRadius + 0.5) * t;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hero.x, hero.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = alpha(p.exitLight, 0.035);
  ctx.lineWidth = Math.max(1, t * 0.05);
  const drift = motion ? time / 1600 : 0;
  // Two sets of wavy lines at slanted angles, with different wavelengths, so they
  // cross unevenly like real caustics instead of forming a regular net.
  for (const [angle, wave, gap, speed] of [[0.6, 0.55, 0.62, 1], [-0.9, 0.8, 0.85, -0.7]] as const) {
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let k = -6; k <= 6; k++) {
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const u = (s / 24 - 0.5) * 2 * r;
        const v = k * t * gap + Math.sin(u / (t * wave) + drift * speed + k * 1.7) * t * 0.2;
        const x = hero.x + u * ca - v * sa;
        const y = hero.y + u * sa + v * ca;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  if (!motion) {
    return; // no rising or drifting with reduced motion
  }
  // 2. Bubbles from the diver's helmet, in small bursts.
  const burst = Math.floor(time / BURST_MS);
  for (const b of [burst - 1, burst]) {
    for (let j = 0; j < 3; j++) {
      const age = time - (b * BURST_MS + j * 140);
      if (age > 0 && age < RISE_MS) {
        bubble(ctx, p.exitLight, hero.x + t * 0.1 + Math.sin(age / 180 + j) * t * 0.05,
          hero.y - t * 0.65 - (age / RISE_MS) * t * 1.6, t * (0.035 + j * 0.012), 1 - age / RISE_MS);
      }
    }
  }
  // 3. Vents: a few known open cells bubble steadily.
  const x0 = Math.max(0, Math.floor(cam.x / t));
  const y0 = Math.max(0, Math.floor(cam.y / t));
  for (let y = y0; y <= Math.min(scene.height - 1, y0 + Math.ceil(viewH / t)); y++) {
    for (let x = x0; x <= Math.min(scene.width - 1, x0 + Math.ceil(viewW / t)); x++) {
      const c = scene.cells[y * scene.width + x];
      if (!c || c.type === 'WALL' || cellNoise(x, y, 150) >= VENT_BELOW) continue;
      for (let m = 0; m < 3; m++) {
        const age = (time + m * 700 + cellNoise(x, y, 151) * 2000) % 2100;
        bubble(ctx, p.exitLight, (x + 0.5) * t + Math.sin(age / 200 + m) * t * 0.06,
          (y + 0.7) * t - (age / 2100) * t * 1.4, t * (0.03 + m * 0.01), 1 - age / 2100);
      }
    }
  }
  // 4. Drifting particles ("marine snow"), slowly sinking across the view.
  ctx.fillStyle = alpha(p.exitLight, 0.3);
  for (let i = 0; i < 40; i++) {
    const px = cam.x + ((cellNoise(i, 0, 152) * viewW + time * 0.004 * (0.5 + cellNoise(i, 1, 152))) % viewW);
    const py = cam.y + ((cellNoise(i, 2, 152) * viewH + time * 0.01 * (0.4 + cellNoise(i, 3, 152))) % viewH);
    const s = Math.max(1, t * 0.025 * (0.5 + cellNoise(i, 4, 152)));
    ctx.fillRect(px, py, s, s);
  }
}

/** One bubble: a thin ring with a bright fleck. */
function bubble(ctx: CanvasRenderingContext2D, colour: string, x: number, y: number, r: number, strength: number): void {
  ctx.strokeStyle = alpha(colour, 0.65 * strength);
  ctx.lineWidth = Math.max(0.6, r * 0.3);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = alpha('#ffffff', 0.7 * strength);
  ctx.fillRect(x - r * 0.4, y - r * 0.5, Math.max(0.6, r * 0.35), Math.max(0.6, r * 0.35));
}
