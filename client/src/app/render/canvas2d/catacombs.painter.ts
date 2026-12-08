import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { Scene, SceneCell, cellNoise, isWall } from '../scene';
import { glow } from './glow';
import { TilePainter, WallDecoration } from './tile-painter';

/** How the wall cell is split: the top cap, then the front face (3/4 top-down view). */
const FACE = 0.42;
/** Wall decorations, chosen by a fixed hash of the cell (cellNoise, salt 7). */
const LAMP_BELOW = 0.14;
const RELIEF_BELOW = 0.32;
const NICHE_BELOW = 0.42;

/**
 * Terrain of the Forgotten Catacombs: sandstone flagstones, block walls with
 * carved reliefs, burial niches and oil lamps, stone-rimmed wells, collapsed
 * glowing loopholes, a rope and daylight shaft at the entrance, and a lit
 * doorway at the exit.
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
    this.contactShadows(ctx, cell, px, py, t, scene);
  }

  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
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
      this.blocks(ctx, px, fy, t, faceH, 2, p.wallMortar, cell, 40);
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
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    // A collapsed, jagged gap in the floor; its glow is drawn in animated().
    const pts = 9;
    ctx.beginPath();
    for (let k = 0; k < pts; k++) {
      const a = (k / pts) * Math.PI * 2;
      const r = t * (0.26 + cellNoise(cell.x, cell.y, 50 + k) * 0.14);
      const x = px + t / 2 + Math.cos(a) * r;
      const y = py + t / 2 + Math.sin(a) * r * 0.8;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = mix(p.loophole, p.pit, 0.55);
    ctx.fill();
    ctx.strokeStyle = p.floorGap;
    ctx.lineWidth = Math.max(1, t * 0.04);
    ctx.stroke();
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
      const pulse = motion ? 0.6 + 0.4 * Math.sin(time / 420 + phase) : 0.8;
      glow(ctx, px + t / 2, py + t / 2, t * 0.75, p.loopholeGlow, 0.45 * pulse);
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
    // Emerald cut: an octagon, a table in the middle, facet lines to the corners.
    const w = t * 0.2;
    const h = t * 0.26;
    const c = t * 0.07;
    const outline: [number, number][] = [
      [-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c],
    ];
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(cx + x, cy + y) : ctx.lineTo(cx + x, cy + y)));
    ctx.closePath();
    ctx.fillStyle = p.gemDark;
    ctx.fill();
    ctx.fillStyle = p.gem;
    ctx.fillRect(cx - w * 0.55, cy - h * 0.6, w * 1.1, h * 1.2);
    ctx.strokeStyle = alpha(p.gemLight, 0.7);
    ctx.lineWidth = Math.max(1, t * 0.015);
    for (const [x, y] of outline) {
      ctx.beginPath();
      ctx.moveTo(cx + x, cy + y);
      ctx.lineTo(cx + Math.sign(x) * w * 0.55, cy + Math.sign(y) * h * 0.6);
      ctx.stroke();
    }
    ctx.fillStyle = alpha(p.gemLight, 0.9);
    ctx.fillRect(cx - w * 0.45, cy - h * 0.5, w * 0.35, h * 0.25); // highlight
  }

  decorationOf(cell: SceneCell): WallDecoration | null {
    const n = cellNoise(cell.x, cell.y, 7);
    if (n < LAMP_BELOW) return 'lamp';
    if (n < RELIEF_BELOW) return cellNoise(cell.x, cell.y, 8) < 0.5 ? 'relief' : 'ankh';
    if (n < NICHE_BELOW) return 'niche';
    return null;
  }

  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void {
    switch (kind) {
      case 'lamp': this.lampBracket(ctx, x, y, w, h); break;
      case 'relief': this.relief(ctx, x, y, w, h, true); break;
      case 'ankh': this.relief(ctx, x, y, w, h, false); break;
      case 'niche': this.niche(ctx, x, y, w, h); break;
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

  /** A carved relief: a standing figure, or an ankh. Light edge plus dark groove. */
  private relief(ctx: CanvasRenderingContext2D, px: number, fy: number, t: number, faceH: number, figure: boolean): void {
    const cx = px + t / 2;
    const top = fy + faceH * 0.18;
    const bottom = fy + faceH * 0.88;
    const draw = (dx: number, dy: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, t * 0.022);
      ctx.beginPath();
      if (figure) {
        const head = (bottom - top) * 0.14;
        ctx.arc(cx + dx, top + head + dy, head, 0, Math.PI * 2);
        ctx.moveTo(cx + dx, top + head * 2 + dy);
        ctx.lineTo(cx + dx, bottom - head * 1.6 + dy);
        ctx.lineTo(cx - head + dx, bottom + dy);
        ctx.moveTo(cx + dx, bottom - head * 1.6 + dy);
        ctx.lineTo(cx + head + dx, bottom + dy);
        ctx.moveTo(cx - head * 1.6 + dx, top + head * 3 + dy);
        ctx.lineTo(cx + head * 1.8 + dx, top + head * 2.6 + dy);
      } else {
        const loop = (bottom - top) * 0.2;
        ctx.ellipse(cx + dx, top + loop + dy, loop * 0.7, loop, 0, 0, Math.PI * 2);
        ctx.moveTo(cx + dx, top + loop * 2 + dy);
        ctx.lineTo(cx + dx, bottom + dy);
        ctx.moveTo(cx - loop * 1.3 + dx, top + loop * 2.4 + dy);
        ctx.lineTo(cx + loop * 1.3 + dx, top + loop * 2.4 + dy);
      }
      ctx.stroke();
    };
    draw(1, 1, alpha(this.palette.wallLight, 0.35));
    draw(0, 0, alpha(this.palette.floorGap, 0.7));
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

  /** Darkens the floor next to walls, so walls seem to stand on it. */
  private contactShadows(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
                         scene: Scene): void {
    const shadow = alpha(this.palette.pit, 0.6);
    const clear = alpha(this.palette.pit, 0);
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
}
