import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { Secret } from '../secret';
import { Scene, SceneCell, cellNoise, isWall } from '../scene';
import { glow } from './glow';
import {
  CarpetEdges, drawBookcase, drawCarpet, drawLadder, drawPainting, drawPanelling, drawPlanks, drawScroll, drawScrollRack,
} from './library-art';
import { contactShadows } from './shading';
import { FURNITURE, TilePainter, WallDecoration, WallStyle } from './tile-painter';
import { drawVortex } from './vortex';
import { drawOddBook } from './secret-art';

/** How the wall cell is split in the 3/4 view: the top, then the front face. */
const FACE = 0.42;
/** Carpets are laid in squares of this many cells; a hash picks which squares. */
const CARPET_BLOCK = 3;
/** Share of squares that have a carpet. */
const CARPET_BELOW = 0.35;

/**
 * Whether the floor at (x, y) lies in a carpeted square. Only the position
 * decides, so a carpet never changes as the fog lifts, and 2D and 3D agree.
 *
 * @param x the column
 * @param y the row
 * @return true if a floor cell here is carpeted
 */
export function carpeted(x: number, y: number): boolean {
  return cellNoise(Math.floor(x / CARPET_BLOCK), Math.floor(y / CARPET_BLOCK), 81) < CARPET_BELOW;
}

/**
 * How a carpeted cell looks: where its border runs (the sides where the
 * carpeted square ends), how ripped it is, and a seed for the details.
 *
 * @param x the column
 * @param y the row
 * @return the edges; holes (0 none, 1 or 2 holes, 3 a torn corner); a seed with
 *   few values, so 3D can share textures between cells
 */
export function carpetLook(x: number, y: number): { edges: CarpetEdges; holes: number; seed: number } {
  const n = cellNoise(x, y, 82);
  const holes = n < 0.22 ? 1 : n < 0.34 ? 2 : n < 0.46 ? 3 : 0;
  return {
    edges: { n: !carpeted(x, y - 1), e: !carpeted(x + 1, y), s: !carpeted(x, y + 1), w: !carpeted(x - 1, y) },
    holes,
    seed: holes * 10 + Math.floor(cellNoise(x, y, 89) * 3),
  };
}

/**
 * Terrain of the Lost Library. Wall cells are mostly bookshelves, with scroll
 * racks, panelled walls hung with old maps and charts, fire-damaged patches, and
 * here and there a reading desk (TH18; toppled bookcases are 3D only). Floors are boards with the odd
 * dropped scroll, and old red carpets, worn and ripped, over some of them; wells are holes through broken boards; loopholes are vortices
 * (TH19); the entrance is a stair up from the catacombs; the exit a pair of doors.
 */
export class LibraryPainter implements TilePainter {
  constructor(readonly palette: ThemePalette) {}

  /** The odd book on the secret shelf (EG1), on the shelf's face. */
  secret(ctx: CanvasRenderingContext2D, secret: Secret, _cell: SceneCell, px: number, py: number, t: number): void {
    drawOddBook(ctx, px, py + t * (1 - FACE), t, t * FACE, secret.found);
  }

  wallStyle(cell: SceneCell): WallStyle {
    const n = cellNoise(cell.x, cell.y, 71);
    // Fire damage comes in patches: one draw per 3x3 block of cells.
    const region = cellNoise(Math.floor(cell.x / 3), Math.floor(cell.y / 3), 72);
    if (n < 0.07) return 'desk';
    if (n < 0.12) return 'fallen';
    if (region < 0.22 && n < 0.7) return 'charred';
    if (n < 0.27) return 'scrolls';
    if (n < 0.4) return 'panel';
    return 'shelf';
  }

  decorationOf(cell: SceneCell): WallDecoration | null {
    const style = this.wallStyle(cell);
    const d = cellNoise(cell.x, cell.y, 73);
    if (style === 'panel') {
      if (d < 0.2) return 'world-map';
      if (d < 0.4) return 'astrolabe';
      if (d < 0.6) return 'temple-plan';
      if (d < 0.78) return 'star-chart';
      return 'lamp';
    }
    if (style === 'shelf' && d < 0.1) return 'ladder';
    return null;
  }

  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void {
    switch (kind) {
      case 'world-map':
      case 'astrolabe':
      case 'temple-plan':
      case 'star-chart': {
        const pw = w * 0.56;
        const ph = Math.min(h * 0.7, pw * 0.8);
        drawPainting(ctx, this.palette, kind, x + (w - pw) / 2, y + h * 0.12, pw, ph);
        break;
      }
      case 'ladder':
        drawLadder(ctx, this.palette, x, y, w, h);
        break;
      case 'lamp': {
        const cx = x + w / 2;
        ctx.fillStyle = this.palette.wallMortar;
        ctx.fillRect(cx - w * 0.015, y + h * 0.3, w * 0.03, h * 0.45);
        ctx.fillStyle = this.palette.wellRim;
        ctx.beginPath();
        ctx.ellipse(cx, y + h * 0.3, w * 0.09, w * 0.035, 0, 0, Math.PI);
        ctx.fill();
        break;
      }
      default:
        break; // other themes' decorations never occur here
    }
  }

  floor(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    drawPlanks(ctx, this.palette, px, py, t, t, 3, cell.x, cell.y);
    if (cell.type === 'FLOOR' && carpeted(cell.x, cell.y)) {
      const look = carpetLook(cell.x, cell.y);
      drawCarpet(ctx, this.palette, px, py, t, look.edges, look.holes, look.seed);
    }
    if (cell.type === 'FLOOR' && cellNoise(cell.x, cell.y, 75) < 0.08) {
      drawScroll(ctx, this.palette, px + t * 0.5, py + t * 0.62, t * 0.42, cellNoise(cell.x, cell.y, 76) * Math.PI);
    }
    contactShadows(ctx, cell, px, py, t, scene, this.palette.pit);
  }

  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    // A toppled bookcase is only drawn in 3D; seen from above it read badly, so the
    // 2D view shows a standing shelf there (TH18). Still a WALL either way.
    const style = this.wallStyle(cell) === 'fallen' ? 'shelf' : this.wallStyle(cell);
    const p = this.palette;
    if (FURNITURE.has(style)) {
      // Still a wall: the floor under furniture is drawn in shadow and the furniture
      // fills the cell, so it does not read as a walkable square.
      this.floor(ctx, cell, px, py, t, scene);
      ctx.fillStyle = alpha(p.pit, 0.5);
      ctx.fillRect(px, py, t, t);
      this.desk(ctx, cell, px, py, t);
      return;
    }
    const faceH = isWall(scene, cell.x, cell.y + 1) ? 0 : t * FACE;
    const topH = t - faceH;
    const charred = style === 'charred';

    // The top: dark boards along the shelf, burnt darker where charred.
    ctx.fillStyle = charred ? mix(p.wallTop, p.pit, 0.55) : p.wallTop;
    ctx.fillRect(px, py, t, topH);
    ctx.strokeStyle = alpha(p.wallMortar, 0.8);
    ctx.lineWidth = Math.max(1, t * 0.02);
    for (const f of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(px, py + topH * f);
      ctx.lineTo(px + t, py + topH * f);
      ctx.stroke();
    }
    // A lit edge where the top meets open ground, so the walls stand out from the boards.
    const edge = Math.max(1.5, t * 0.05);
    ctx.fillStyle = alpha(p.wallLight, 0.75);
    if (!isWall(scene, cell.x, cell.y - 1)) ctx.fillRect(px, py, t, edge);
    if (!isWall(scene, cell.x - 1, cell.y)) ctx.fillRect(px, py, edge, topH);
    if (!isWall(scene, cell.x + 1, cell.y)) ctx.fillRect(px + t - edge, py, edge, topH);

    if (faceH > 0) {
      const fy = py + topH;
      if (style === 'scrolls') {
        drawScrollRack(ctx, p, px, fy, t, faceH, 4, 2, cell.x * 131 + cell.y);
      } else if (style === 'panel') {
        drawPanelling(ctx, p, px, fy, t, faceH);
      } else {
        drawBookcase(ctx, p, px, fy, t, faceH, 2, cell.x * 131 + cell.y);
      }
      if (charred) {
        this.soot(ctx, cell, px, fy, t, faceH);
      }
      ctx.fillStyle = alpha(p.wallLight, 0.45);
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
    // A hole broken through the boards: ragged, black, with splintered stubs round it.
    ctx.fillStyle = p.pit;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const r = t * (0.27 + cellNoise(cell.x, cell.y, 40 + k) * 0.1);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.85;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + cellNoise(cell.x, cell.y, 50 + k);
      ctx.save();
      ctx.translate(cx + Math.cos(a) * t * 0.3, cy + Math.sin(a) * t * 0.26);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = mix(p.floorLight, p.wellRim, cellNoise(cell.x, k, 51));
      ctx.fillRect(-t * 0.05, -t * 0.09, t * 0.1, t * 0.16);
      ctx.restore();
    }
  }

  loophole(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene); // the vortex itself is animated()
  }

  entrance(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    // Stone steps up from the catacombs below, lighter towards the top.
    for (let s = 0; s < 4; s++) {
      const sy = py + t * (0.12 + s * 0.2);
      ctx.fillStyle = mix(p.entrance, p.pit, s * 0.18);
      ctx.fillRect(px + t * 0.12, sy, t * 0.76, t * 0.18);
      ctx.fillStyle = alpha(p.exitLight, 0.25 - s * 0.05);
      ctx.fillRect(px + t * 0.12, sy, t * 0.76, Math.max(1, t * 0.03));
    }
  }

  exit(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    const jamb = t * 0.12;
    const open = ctx.createLinearGradient(0, py + t * 0.15, 0, py + t);
    open.addColorStop(0, p.exitLight);
    open.addColorStop(1, alpha(p.exitLight, 0.25));
    ctx.fillStyle = open;
    ctx.fillRect(px + jamb, py + t * 0.16, t - 2 * jamb, t * 0.84);
    // the two doors swung open, seen edge-on
    ctx.fillStyle = mix(p.wallTop, p.wallLight, 0.25);
    ctx.beginPath();
    ctx.moveTo(px + jamb, py + t * 0.16);
    ctx.lineTo(px + jamb + t * 0.14, py + t * 0.28);
    ctx.lineTo(px + jamb + t * 0.14, py + t * 0.98);
    ctx.lineTo(px + jamb, py + t);
    ctx.moveTo(px + t - jamb, py + t * 0.16);
    ctx.lineTo(px + t - jamb - t * 0.14, py + t * 0.28);
    ctx.lineTo(px + t - jamb - t * 0.14, py + t * 0.98);
    ctx.lineTo(px + t - jamb, py + t);
    ctx.fill();
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(px, py + t * 0.04, jamb, t * 0.96);
    ctx.fillRect(px + t - jamb, py + t * 0.04, jamb, t * 0.96);
    ctx.fillRect(px, py, t, t * 0.16);
    ctx.fillStyle = alpha(p.wallLight, 0.6);
    ctx.fillRect(px, py, t, Math.max(1, t * 0.035));
  }

  animated(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
           scene: Scene, time: number, motion: boolean): void {
    const p = this.palette;
    const phase = cellNoise(cell.x, cell.y, 60) * 1000;
    const flicker = motion ? 0.85 + 0.15 * Math.sin((time + phase) / 90) * Math.sin((time + phase) / 37) : 1;
    if (cell.type === 'LOOPHOLE') {
      drawVortex(ctx, px, py, t, cell.x, cell.y, time, motion, { core: p.pit, swirl: p.loophole, edge: p.loopholeGlow });
      return;
    }
    if (cell.type === 'EXIT') {
      glow(ctx, px + t / 2, py + t * 0.6, t * 1.4, p.exitLight, 0.3 * flicker);
      return;
    }
    if (cell.type !== 'WALL') {
      return;
    }
    const style = this.wallStyle(cell);
    const hasFace = !isWall(scene, cell.x, cell.y + 1);
    if (style === 'desk') {
      const [cx, cy] = this.deskCandle(cell, px, py, t);
      this.flame(ctx, cx, cy, t, flicker);
    } else if (hasFace && this.decorationOf(cell) === 'lamp') {
      this.flame(ctx, px + t / 2, py + t * (1 - FACE) + t * FACE * 0.25, t, flicker);
    } else if (hasFace && style === 'charred') {
      // a few embers still glowing in the ash
      for (let k = 0; k < 3; k++) {
        const on = motion ? 0.5 + 0.5 * Math.sin(time / (180 + k * 70) + phase + k) : 0.7;
        ctx.fillStyle = alpha(p.lanternGlow, 0.5 + 0.5 * on);
        const ex = px + t * (0.2 + cellNoise(cell.x, cell.y, 90 + k) * 0.6);
        const ey = py + t * (1 - FACE * (0.15 + cellNoise(cell.x, cell.y, 95 + k) * 0.3));
        ctx.fillRect(ex, ey, Math.max(1, t * 0.03), Math.max(1, t * 0.03));
      }
    }
  }

  gem(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, time: number, motion: boolean): void {
    const p = this.palette;
    const bob = motion ? Math.sin(time / 380) * t * 0.04 : 0;
    const cx = px + t / 2;
    const cy = py + t / 2 + bob;
    glow(ctx, cx, cy, t * 0.7, p.gem, 0.5);
    // A rounded stone, cut on top: a hexagonal table and six facets.
    const r = t * 0.2;
    const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r * 1.1);
    body.addColorStop(0, p.gemLight);
    body.addColorStop(0.45, p.gem);
    body.addColorStop(1, p.gemDark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha(p.gemLight, 0.65);
    ctx.lineWidth = Math.max(1, t * 0.014);
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const x = cx + Math.cos(a) * r * 0.48;
      const y = cy + Math.sin(a) * r * 0.52;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      if (k < 6) {
        ctx.moveTo(x, y);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.1);
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
    ctx.fillStyle = alpha('#ffffff', 0.75);
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.35, cy - r * 0.45, r * 0.18, r * 0.1, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A reading desk from above: open book, scroll, inkwell, candle, and a chair. */
  private desk(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number): void {
    const p = this.palette;
    ctx.save();
    ctx.translate(px + t / 2, py + t / 2);
    ctx.rotate(Math.floor(cellNoise(cell.x, cell.y, 77) * 4) * (Math.PI / 2));
    ctx.translate(-t / 2, -t / 2);
    ctx.fillStyle = mix(p.wallTop, p.wallLight, 0.15); // chair
    ctx.fillRect(t * 0.34, t * 0.72, t * 0.32, t * 0.22);
    ctx.fillStyle = alpha(p.pit, 0.55); // desk shadow
    ctx.fillRect(t * 0.08, t * 0.12, t * 0.88, t * 0.62);
    ctx.fillStyle = mix(p.wallLight, p.floor, 0.45); // desk top
    ctx.fillRect(t * 0.04, t * 0.06, t * 0.88, t * 0.62);
    ctx.strokeStyle = p.wallMortar;
    ctx.lineWidth = Math.max(1, t * 0.03);
    ctx.strokeRect(t * 0.04, t * 0.06, t * 0.88, t * 0.62);
    ctx.fillStyle = p.parchment; // open book
    ctx.fillRect(t * 0.32, t * 0.3, t * 0.17, t * 0.24);
    ctx.fillRect(t * 0.5, t * 0.3, t * 0.17, t * 0.24);
    ctx.strokeStyle = alpha(p.wallMortar, 0.55);
    ctx.lineWidth = Math.max(0.5, t * 0.008);
    for (let l = 0; l < 4; l++) {
      for (const bx of [0.34, 0.52]) {
        ctx.beginPath();
        ctx.moveTo(t * bx, t * (0.35 + l * 0.045));
        ctx.lineTo(t * (bx + 0.13), t * (0.35 + l * 0.045));
        ctx.stroke();
      }
    }
    drawScroll(ctx, p, t * 0.26, t * 0.58, t * 0.24, 0.3);
    ctx.fillStyle = p.wallMortar; // inkwell
    ctx.beginPath();
    ctx.arc(t * 0.76, t * 0.55, t * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.parchment; // candle (its flame is animated)
    ctx.beginPath();
    ctx.arc(t * 0.78, t * 0.27, t * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Where the desk candle stands, after the desk's turn, in canvas pixels. */
  private deskCandle(cell: SceneCell, px: number, py: number, t: number): [number, number] {
    const turn = Math.floor(cellNoise(cell.x, cell.y, 77) * 4) * (Math.PI / 2);
    const dx = t * 0.28;
    const dy = -t * 0.23;
    return [px + t / 2 + dx * Math.cos(turn) - dy * Math.sin(turn), py + t / 2 + dx * Math.sin(turn) + dy * Math.cos(turn)];
  }

  /** Soot climbing a burnt face, and a few holes burnt through the books. */
  private soot(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, fy: number, t: number, faceH: number): void {
    const p = this.palette;
    const g = ctx.createLinearGradient(0, fy + faceH, 0, fy);
    g.addColorStop(0, alpha(p.pit, 0.85));
    g.addColorStop(0.7, alpha(p.pit, 0.45));
    g.addColorStop(1, alpha(p.pit, 0.2));
    ctx.fillStyle = g;
    ctx.fillRect(px, fy, t, faceH);
    ctx.fillStyle = alpha(p.pit, 0.9);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(px + t * (0.2 + cellNoise(cell.x, cell.y, 130 + k) * 0.6), fy + faceH * (0.3 + k * 0.2),
        t * 0.08, faceH * 0.12, cellNoise(cell.x, cell.y, 135 + k), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** A small flame with its warm halo. */
  private flame(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, flicker: number): void {
    glow(ctx, x, y, t * 1.1 * flicker, this.palette.lampFlame, 0.3);
    ctx.fillStyle = this.palette.lampFlame;
    ctx.beginPath();
    ctx.ellipse(x, y - t * 0.04, t * 0.03, t * 0.065 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
