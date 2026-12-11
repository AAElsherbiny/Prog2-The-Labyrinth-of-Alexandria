import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { Secret } from '../secret';
import { Scene, SceneCell, cellNoise, isWall } from '../scene';
import { FriezeSlice, drawApisRelief, drawNicheMural, drawOfferingRelief, drawProcession, drawWingedDisk } from './catacombs-art';
import { glow } from './glow';
import { contactShadows } from './shading';
import { FURNITURE, TilePainter, WallDecoration, WallStyle } from './tile-painter';
import { drawVortex } from './vortex';
import { drawCartouche } from './secret-art';

/** How the wall cell is split: the top cap, then the front face (3/4 top-down view). */
const FACE = 0.42;
/** Decorations on plain stone walls, chosen by a fixed hash of the cell (cellNoise, salt 7). */
const LAMP_BELOW = 0.14;
const DISK_BELOW = 0.22;
const NICHE_BELOW = 0.32;
/** Walls are grouped in blocks of this many columns; a block may hold one long carving. */
const FRIEZE_BLOCK = 4;
/** Share of blocks (of one row) that hold a carved procession over 2 or 3 walls. */
const FRIEZE_BELOW = 0.3;
/** Wall styles of each procession slice, left to right. */
const FRIEZE_STYLES: Record<2 | 3, WallStyle[]> = {
  2: ['frieze2a', 'frieze2b'],
  3: ['frieze3a', 'frieze3b', 'frieze3c'],
};

/**
 * Which slice of a long carving (TH18) the wall at (x, y) shows, or null.
 * Only the position decides: each row is cut into blocks of 4 columns; a
 * block is chosen by a hash, then the run's length (2 or 3) and where it
 * starts inside the block. So the answer never changes as the fog lifts, and
 * two runs never overlap. If a neighbour in the run turns out to be floor,
 * that slice is simply not drawn; each slice is complete on its own.
 *
 * @param x the wall's column
 * @param y the wall's row
 * @return the run's length and this wall's place in it (0 = leftmost), or null
 */
export function friezeAt(x: number, y: number): FriezeSlice | null {
  const block = Math.floor(x / FRIEZE_BLOCK);
  if (cellNoise(block, y, 77) >= FRIEZE_BELOW) {
    return null;
  }
  const length: 2 | 3 = cellNoise(block, y, 78) < 0.5 ? 2 : 3;
  const start = block * FRIEZE_BLOCK + Math.floor(cellNoise(block, y, 79) * (FRIEZE_BLOCK - length + 1));
  const part = x - start;
  return part >= 0 && part < length ? { length, part } : null;
}

/**
 * The slice a frieze wall style stands for (the inverse of FRIEZE_STYLES).
 *
 * @param style a wall style
 * @return the slice, or null if the style is not a frieze
 */
export function sliceOf(style: WallStyle): FriezeSlice | null {
  for (const length of [2, 3] as const) {
    const part = FRIEZE_STYLES[length].indexOf(style);
    if (part >= 0) return { length, part };
  }
  return null;
}

/**
 * Terrain of the Forgotten Catacombs, after Kom El-Shoqafa: sandstone flagstones;
 * walls of plain stone (with oil lamps, winged sun disks and burial niches),
 * carved relief walls (the Apis bull; offerings to Osiris), painted burial
 * niches, and statues and papyrus columns standing in wall cells (TH18);
 * stone-rimmed wells, shadow-vortex loopholes (TH19), a rope and daylight at
 * the entrance, and a lit doorway at the exit.
 */
export class CatacombsPainter implements TilePainter {
  constructor(readonly palette: ThemePalette) {}

  floor(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    ctx.fillStyle = p.floorGap;
    ctx.fillRect(px, py, t, t);
    // Four flagstones per cell, each a slightly different shade (fixed per cell).
    const gap = Math.max(1, t * 0.035);
    const half = t / 2;
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const n = cellNoise(cell.x * 2 + i, cell.y * 2 + j, 1);
        ctx.fillStyle = mix(p.floor, n > 0.5 ? p.floorLight : p.floorGap, Math.abs(n - 0.5) * 0.5);
        ctx.fillRect(px + i * half + gap / 2, py + j * half + gap / 2, half - gap, half - gap);
      }
    }
    // Grit: a few darker specks.
    ctx.fillStyle = alpha(p.floorGap.slice(0, 7), 0.5);
    for (let k = 0; k < 5; k++) {
      const sx = cellNoise(cell.x, cell.y, 10 + k) * t;
      const sy = cellNoise(cell.x, cell.y, 20 + k) * t;
      ctx.fillRect(px + sx, py + sy, Math.max(1, t * 0.03), Math.max(1, t * 0.03));
    }
    // A crack on about one stone in six.
    if (cellNoise(cell.x, cell.y, 3) < 0.17) {
      ctx.strokeStyle = alpha(p.floorGap, 0.8);
      ctx.lineWidth = Math.max(1, t * 0.025);
      ctx.beginPath();
      ctx.moveTo(px + t * 0.2, py + t * (0.3 + cellNoise(cell.x, cell.y, 4) * 0.4));
      ctx.lineTo(px + t * 0.45, py + t * 0.5);
      ctx.lineTo(px + t * 0.55, py + t * (0.4 + cellNoise(cell.x, cell.y, 5) * 0.3));
      ctx.lineTo(px + t * 0.8, py + t * 0.7);
      ctx.stroke();
    }
    contactShadows(ctx, cell, px, py, t, scene, p.pit);
  }

  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    // Statues and columns stand in alcoves in 3D only; seen from above they looked
    // like loose objects, so the 2D view draws plain stone there (TH18).
    const raw = this.wallStyle(cell);
    const style: WallStyle = FURNITURE.has(raw) ? 'stone' : raw;
    // A front face shows only where the cell below is not a known wall.
    const faceH = isWall(scene, cell.x, cell.y + 1) ? 0 : t * FACE;
    const topH = t - faceH;

    // Top cap: two rows of blocks with staggered joints.
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(px, py, t, topH);
    this.blocks(ctx, px, py, t, topH, 2, p.wallMortar, cell, 30);
    ctx.fillStyle = alpha(p.wallLight, 0.35);
    ctx.fillRect(px, py, t, Math.max(1, t * 0.04));
    // A dark outline wherever the cap meets open ground, so walls read as raised blocks.
    const edge = Math.max(1.5, t * 0.05);
    ctx.fillStyle = p.floorGap;
    if (!isWall(scene, cell.x, cell.y - 1)) ctx.fillRect(px, py, t, edge);
    if (!isWall(scene, cell.x - 1, cell.y)) ctx.fillRect(px, py, edge, topH);
    if (!isWall(scene, cell.x + 1, cell.y)) ctx.fillRect(px + t - edge, py, edge, topH);

    if (faceH > 0) {
      const fy = py + topH;
      const grad = ctx.createLinearGradient(0, fy, 0, fy + faceH);
      grad.addColorStop(0, p.wallFace);
      grad.addColorStop(1, mix(p.wallFace, p.floorGap, 0.6));
      ctx.fillStyle = grad;
      ctx.fillRect(px, fy, t, faceH);
      if (style === 'apis') {
        drawApisRelief(ctx, p, px, fy, t, faceH, cell.x * 31 + cell.y);
      } else if (style === 'offering') {
        drawOfferingRelief(ctx, p, px, fy, t, faceH, cell.x * 31 + cell.y);
      } else if (style === 'mural') {
        drawNicheMural(ctx, p, px, fy, t, faceH);
      } else if (sliceOf(style)) {
        drawProcession(ctx, p, px, fy, t, faceH, sliceOf(style)!);
      } else {
        this.blocks(ctx, px, fy, t, faceH, 2, p.wallMortar, cell, 40);
      }
      // The edge between cap and face catches the light.
      ctx.fillStyle = alpha(p.wallLight, 0.5);
      ctx.fillRect(px, fy, t, Math.max(1, t * 0.03));

      const kind = this.decorationOf(cell);
      if (kind) {
        this.drawDecoration(ctx, kind, px, fy, t, faceH);
      }
    }
  }

  well(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    const cx = px + t / 2;
    const cy = py + t / 2;
    // Stone rim: a ring of twelve blocks.
    ctx.fillStyle = p.wellRim;
    ctx.beginPath();
    ctx.arc(cx, cy, t * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.wallMortar;
    ctx.lineWidth = Math.max(1, t * 0.025);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * t * 0.29, cy + Math.sin(a) * t * 0.29);
      ctx.lineTo(cx + Math.cos(a) * t * 0.42, cy + Math.sin(a) * t * 0.42);
      ctx.stroke();
    }
    // The shaft: black in the middle, a little light on the far (upper) wall.
    const pit = ctx.createRadialGradient(cx, cy + t * 0.05, t * 0.02, cx, cy, t * 0.3);
    pit.addColorStop(0, p.pit);
    pit.addColorStop(0.75, p.pit);
    pit.addColorStop(1, mix(p.wellRim, p.pit, 0.7));
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(cx, cy, t * 0.29, 0, Math.PI * 2);
    ctx.fill();
  }

  loophole(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    // Only the floor here: the vortex moves, so it is drawn every frame in animated() (TH19).
    this.floor(ctx, cell, px, py, t, scene);
  }

  entrance(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    const cx = px + t / 2;
    const cy = py + t / 2;
    // Daylight falling through the hole the explorer was lowered through.
    const shaft = ctx.createRadialGradient(cx, cy, 0, cx, cy, t * 0.55);
    shaft.addColorStop(0, alpha(p.exitLight, 0.35));
    shaft.addColorStop(1, alpha(p.exitLight, 0));
    ctx.fillStyle = shaft;
    ctx.fillRect(px, py, t, t);
    // The rope: hanging from above, coiled on the floor.
    ctx.strokeStyle = p.entrance;
    ctx.lineWidth = Math.max(1.5, t * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx + t * 0.12, py);
    ctx.lineTo(cx + t * 0.12, cy - t * 0.05);
    ctx.stroke();
    for (let r = 0.08; r <= 0.2; r += 0.06) {
      ctx.beginPath();
      ctx.ellipse(cx + t * 0.12, cy + t * 0.12, t * r, t * r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  exit(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    // A stone doorway: two jambs and a lintel, daylight in the opening.
    const jamb = t * 0.16;
    const open = ctx.createLinearGradient(0, py + t * 0.15, 0, py + t);
    open.addColorStop(0, p.exitLight);
    open.addColorStop(1, alpha(p.exitLight, 0.25));
    ctx.fillStyle = open;
    ctx.fillRect(px + jamb, py + t * 0.18, t - 2 * jamb, t * 0.82);
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(px, py + t * 0.05, jamb, t * 0.95);
    ctx.fillRect(px + t - jamb, py + t * 0.05, jamb, t * 0.95);
    ctx.fillRect(px, py, t, t * 0.18);
    ctx.fillStyle = alpha(p.wallLight, 0.6);
    ctx.fillRect(px, py, t, Math.max(1, t * 0.04));
    ctx.fillStyle = p.wallMortar;
    ctx.fillRect(px + t * 0.42, py + t * 0.06, t * 0.16, t * 0.08); // keystone
  }

  animated(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
           scene: Scene, time: number, motion: boolean): void {
    const p = this.palette;
    const phase = cellNoise(cell.x, cell.y, 60) * 1000; // lamps do not flicker in step
    const flicker = motion ? 0.85 + 0.15 * Math.sin((time + phase) / 90) * Math.sin((time + phase) / 37) : 1;

    if (cell.type === 'WALL' && !isWall(scene, cell.x, cell.y + 1) && this.decorationOf(cell) === 'lamp') {
      const fx = px + t / 2;
      const fy = py + t * (1 - FACE) + t * FACE * 0.25;
      glow(ctx, fx, fy, t * 1.3 * flicker, p.lampFlame, 0.28);
      ctx.fillStyle = p.lampFlame;
      ctx.beginPath();
      ctx.ellipse(fx, fy - t * 0.04, t * 0.035, t * 0.07 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cell.type === 'LOOPHOLE') {
      drawVortex(ctx, px, py, t, cell.x, cell.y, time, motion, { core: p.pit, swirl: p.loophole, edge: p.loopholeGlow });
    } else if (cell.type === 'EXIT') {
      glow(ctx, px + t / 2, py + t * 0.6, t * 1.4, p.exitLight, 0.3 * flicker);
    }
  }

  gem(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, time: number, motion: boolean): void {
    const p = this.palette;
    const bob = motion ? Math.sin(time / 380) * t * 0.04 : 0;
    const cx = px + t / 2;
    const cy = py + t / 2 + bob;
    glow(ctx, cx, cy, t * 0.7, p.gem, 0.45);
    // Oval brilliant cut (as the 3D stone): an oval outline, an oval table in the
    // middle, and facets between them, shaded deep, mid and bright in turn.
    const rx = t * 0.17;
    const ry = t * 0.23;
    const n = 12;
    const rim = (k: number, s: number): [number, number] => [
      cx + Math.cos((k / n) * Math.PI * 2 - Math.PI / 2) * rx * s,
      cy + Math.sin((k / n) * Math.PI * 2 - Math.PI / 2) * ry * s,
    ];
    const shades = [p.gemDark, p.gem, mix(p.gem, p.gemLight, 0.45), p.gem];
    for (let k = 0; k < n; k++) {
      const [a, b, c2, d] = [rim(k, 1), rim(k + 1, 1), rim(k + 1, 0.55), rim(k, 0.55)];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(c2[0], c2[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.closePath();
      ctx.fillStyle = shades[k % shades.length];
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(p.gem, p.gemLight, 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(p.gemDark, 0.9);
    ctx.lineWidth = Math.max(1, t * 0.012);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = alpha(p.gemLight, 0.85);
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.25, cy - ry * 0.3, rx * 0.18, ry * 0.1, -0.5, 0, Math.PI * 2);
    ctx.fill(); // highlight
  }

  /** The cartouche of names on the secret statue's plinth (EG2), in 2D on the wall's face. */
  secret(ctx: CanvasRenderingContext2D, secret: Secret, _cell: SceneCell, px: number, py: number, t: number): void {
    const p = this.palette;
    drawCartouche(ctx, px + t * 0.48, py + t * (1 - FACE / 2), t * 0.74, t * FACE * 0.55, mix(p.wallFace, p.wallLight, 0.45),
      p.wallMortar, secret.found);
  }

  wallStyle(cell: SceneCell): WallStyle {
    const slice = friezeAt(cell.x, cell.y);
    if (slice) return FRIEZE_STYLES[slice.length][slice.part];
    const n = cellNoise(cell.x, cell.y, 71);
    if (n < 0.04) return 'statue';
    if (n < 0.08) return 'pillar';
    if (n < 0.17) return 'apis';
    if (n < 0.26) return 'offering';
    if (n < 0.34) return 'mural';
    return 'stone';
  }

  decorationOf(cell: SceneCell): WallDecoration | null {
    if (this.wallStyle(cell) !== 'stone') {
      return null; // carved, painted and standing walls carry nothing else
    }
    const n = cellNoise(cell.x, cell.y, 7);
    if (n < LAMP_BELOW) return 'lamp';
    if (n < DISK_BELOW) return 'winged-disk';
    if (n < NICHE_BELOW) return 'niche';
    return null;
  }

  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void {
    switch (kind) {
      case 'lamp': this.lampBracket(ctx, x, y, w, h); break;
      case 'winged-disk': drawWingedDisk(ctx, this.palette, x + w * 0.05, y + h * 0.05, w * 0.9, h * 0.5); break;
      case 'niche': this.niche(ctx, x, y, w, h); break;
      default: break; // other themes' decorations never occur here
    }
  }

  /** Draws rows of blocks with mortar joints, staggered row by row. */
  private blocks(ctx: CanvasRenderingContext2D, px: number, py: number, w: number, h: number,
                 rows: number, mortar: string, cell: SceneCell, salt: number): void {
    ctx.strokeStyle = mortar;
    ctx.lineWidth = Math.max(1, w * 0.025);
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = py + r * rowH;
      if (r > 0) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px + w, y);
        ctx.stroke();
      }
      const offset = ((cell.x + r + cell.y) % 2) * 0.5 + cellNoise(cell.x, cell.y, salt + r) * 0.2;
      const jx = px + w * ((0.25 + offset) % 1);
      ctx.beginPath();
      ctx.moveTo(jx, y);
      ctx.lineTo(jx, y + rowH);
      ctx.stroke();
    }
  }

  /** The metal bracket and bowl of an oil lamp; the flame is animated. */
  private lampBracket(ctx: CanvasRenderingContext2D, px: number, fy: number, t: number, faceH: number): void {
    const cx = px + t / 2;
    const by = fy + faceH * 0.3;
    ctx.fillStyle = this.palette.floorGap;
    ctx.fillRect(cx - t * 0.015, by, t * 0.03, faceH * 0.45);
    ctx.fillStyle = this.palette.wellRim;
    ctx.beginPath();
    ctx.ellipse(cx, by, t * 0.09, t * 0.035, 0, 0, Math.PI);
    ctx.fill();
  }

  /** A small burial niche: a dark arched recess in the face. */
  private niche(ctx: CanvasRenderingContext2D, px: number, fy: number, t: number, faceH: number): void {
    const w = t * 0.44;
    const x = px + (t - w) / 2;
    const top = fy + faceH * 0.2;
    const h = faceH * 0.7;
    ctx.fillStyle = mix(this.palette.pit, this.palette.wallFace, 0.25);
    ctx.beginPath();
    ctx.moveTo(x, top + h);
    ctx.lineTo(x, top + w / 2);
    ctx.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, top + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(this.palette.wallLight, 0.4);
    ctx.lineWidth = Math.max(1, t * 0.02);
    ctx.stroke();
  }

}
