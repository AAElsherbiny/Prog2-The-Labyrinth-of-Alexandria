import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { pharosSide2d } from '../pharos';
import { Scene, SceneCell, cellNoise, isWall } from '../scene';
import { glow } from './glow';
import {
  drawArchFace, drawBeam, drawBrazier, drawLanding, drawLimestoneFace, drawLimestoneTop, drawOpal, drawPharos,
  drawSeaGate, drawTrapdoor, drawWindowFace,
} from './lighthouse-art';
import { drawPainting } from './library-art';
import { contactShadows } from './shading';
import { FURNITURE, Landmark2D, Painting, TilePainter, WallDecoration, WallStyle } from './tile-painter';
import { drawVortex } from './vortex';

/** How the wall cell is split: the top cap, then the front face (3/4 top-down view). */
const FACE = 0.42;
/** The share of the outer wall's cells that have a window onto the sea. */
const WINDOWS_OUTSIDE = 0.45;
/** Of plain limestone walls: below BRAZIER_BELOW a brazier, then up to PAINTING_BELOW a framed chart. */
const BRAZIER_BELOW = 0.1;
const PAINTING_BELOW = 0.2;
/** Charts hung in the fortress: maps, the stars, instruments, old plans. */
const PAINTINGS: readonly Painting[] = ['world-map', 'star-chart', 'astrolabe', 'temple-plan'];
/**
 * The 2D tower's size: one of its units is this many cells, so the whole
 * tower (about 8.5 units with the statue) is about 5 cells tall.
 */
const TOWER_UNIT = 0.6;
/** How far outside the maze's edge the tower's foot is drawn in 2D, in cells. */
const TOWER_OFF = 1.6;

/**
 * Terrain of the fortress at the foot of the Lighthouse of Pharos, by night
 * (TH12, TH18): pale limestone courtyards; limestone walls (some with a
 * bronze brazier), windows onto the moonlit sea in the outer walls, bricked-up
 * arches, framed maps and star charts; firewood stacks, a hoist, ropes and an
 * anchor, broken stairs standing in wall cells (3D only: 2D draws plain walls); open
 * trapdoors for wells, sea-green vortices for loopholes (TH19), steps up out
 * of the sea at the entrance, a sea gate at the exit. The tower itself stands
 * outside the maze and is drawn by landmark(), with its sweeping beam.
 */
export class LighthousePainter implements TilePainter {
  /** The palette the framed charts are drawn with: a bronze frame, dark ink (drawPainting reads these). */
  private readonly framed: ThemePalette;

  constructor(readonly palette: ThemePalette) {
    const bronze = palette.accents[0] ?? palette.wallTop;
    this.framed = { ...palette, wallTop: mix(bronze, palette.wallMortar, 0.2), wallLight: mix(bronze, '#ffe2a0', 0.45),
      wallMortar: '#2a1a0e' };
  }

  floor(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    ctx.fillStyle = p.floorGap;
    ctx.fillRect(px, py, t, t);
    // Big flagstones: two per cell, laid in running bond (the joint moves along each row).
    const gap = Math.max(1, t * 0.03);
    const shift = (cell.y % 2) * 0.5;
    for (let k = -1; k < 2; k++) {
      const x0 = Math.max(px, px + (k + shift) * t * 0.5 + gap / 2);
      const x1 = Math.min(px + t, px + (k + 1 + shift) * t * 0.5 - gap / 2);
      if (x1 <= x0) continue;
      const n = cellNoise(cell.x * 3 + k, cell.y, 80);
      ctx.fillStyle = mix(p.floor, n > 0.5 ? p.floorLight : p.floorGap, Math.abs(n - 0.5) * 0.45);
      ctx.fillRect(x0, py + gap / 2, x1 - x0, t - gap);
    }
    if (cellNoise(cell.x, cell.y, 81) < 0.25) { // drifted sand in a corner
      ctx.fillStyle = alpha(p.parchment, 0.18);
      ctx.beginPath();
      ctx.ellipse(px + t * (0.2 + cellNoise(cell.x, cell.y, 82) * 0.6), py + t * 0.85, t * 0.3, t * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    contactShadows(ctx, cell, px, py, t, scene, p.pit);
  }

  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    const style = this.wallStyle(cell, scene);
    const seed = cell.x * 31 + cell.y;
    // The standing things (firewood, hoist, ropes, stairs) are 3D only: from above
    // they read badly, so the 2D view draws their cells as plain limestone walls.
    const face = FURNITURE.has(style) ? 'limestone' : style;
    const faceH = isWall(scene, cell.x, cell.y + 1) ? 0 : t * FACE;
    const topH = t - faceH;
    drawLimestoneTop(ctx, p, px, py, t, topH, seed);
    const edge = Math.max(1.5, t * 0.05);
    ctx.fillStyle = p.floorGap; // a dark outline where the cap meets open ground
    if (!isWall(scene, cell.x, cell.y - 1)) ctx.fillRect(px, py, t, edge);
    if (!isWall(scene, cell.x - 1, cell.y)) ctx.fillRect(px, py, edge, topH);
    if (!isWall(scene, cell.x + 1, cell.y)) ctx.fillRect(px + t - edge, py, edge, topH);
    if (faceH > 0) {
      const fy = py + topH;
      if (face === 'window') drawWindowFace(ctx, p, px, fy, t, faceH, seed);
      else if (face === 'arch') drawArchFace(ctx, p, px, fy, t, faceH, seed);
      else drawLimestoneFace(ctx, p, px, fy, t, faceH, seed);
      ctx.fillStyle = alpha(p.wallLight, 0.5);
      ctx.fillRect(px, fy, t, Math.max(1, t * 0.03));
      const kind = this.decorationOf(cell, scene);
      if (kind) {
        this.drawDecoration(ctx, kind, px, fy, t, faceH);
      }
    }
  }

  well(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene);
    drawTrapdoor(ctx, this.palette, px, py, t);
  }

  loophole(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene); // the vortex moves: animated() (TH19)
  }

  entrance(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene);
    drawLanding(ctx, this.palette, px, py, t, 0, false); // the ripples move in animated()
  }

  exit(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene);
    drawSeaGate(ctx, this.palette, px, py, t);
  }

  animated(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
           scene: Scene, time: number, motion: boolean): void {
    const p = this.palette;
    const phase = cellNoise(cell.x, cell.y, 83) * 1000;
    const flicker = motion ? 0.85 + 0.15 * Math.sin((time + phase) / 85) * Math.sin((time + phase) / 33) : 1;
    if (cell.type === 'WALL') {
      if (!isWall(scene, cell.x, cell.y + 1) && this.decorationOf(cell, scene) === 'brazier') {
        const fx = px + t / 2;
        const fy = py + t * (1 - FACE) + t * FACE * 0.3;
        glow(ctx, fx, fy, t * 1.5 * flicker, p.lampFlame, 0.3);
        ctx.fillStyle = p.lampFlame;
        ctx.beginPath();
        ctx.ellipse(fx, fy - t * 0.06, t * 0.06, t * 0.1 * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cell.type === 'LOOPHOLE') {
      drawVortex(ctx, px, py, t, cell.x, cell.y, time, motion, { core: p.pit, swirl: p.loophole, edge: p.loopholeGlow });
    } else if (cell.type === 'EXIT') {
      glow(ctx, px + t / 2, py + t * 0.6, t * 1.4, p.exitLight, 0.3);
    } else if (cell.type === 'ENTRANCE' && motion) {
      drawLanding(ctx, p, px, py, t, time, motion);
    }
  }

  gem(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, time: number, motion: boolean): void {
    const bob = motion ? Math.sin(time / 380) * t * 0.04 : 0;
    glow(ctx, px + t / 2, py + t / 2 + bob, t * 0.7, this.palette.gem, 0.45);
    drawOpal(ctx, this.palette, px + t / 2, py + t / 2 + bob, t, motion ? time : 0);
  }

  wallStyle(cell: SceneCell, scene: Scene): WallStyle {
    // Windows look out to sea, so only the maze's outer wall has them (about half its cells).
    const outer = cell.x === 0 || cell.y === 0 || cell.x === scene.width - 1 || cell.y === scene.height - 1;
    if (outer && cellNoise(cell.x, cell.y, 96) < WINDOWS_OUTSIDE) return 'window';
    // Plain walls are the main thing; about 1 wall in 14 is a standing object (3D).
    const n = cellNoise(cell.x, cell.y, 84);
    if (n < 0.02) return 'firewood';
    if (n < 0.035) return 'hoist';
    if (n < 0.055) return 'ropes';
    if (n < 0.07) return 'stairs';
    if (n < 0.12) return 'arch';
    return 'limestone';
  }

  decorationOf(cell: SceneCell, scene: Scene): WallDecoration | null {
    if (this.wallStyle(cell, scene) !== 'limestone') {
      return null;
    }
    const n = cellNoise(cell.x, cell.y, 85);
    if (n < BRAZIER_BELOW) return 'brazier';
    if (n < PAINTING_BELOW) return PAINTINGS[Math.floor(cellNoise(cell.x, cell.y, 98) * PAINTINGS.length)];
    return null;
  }

  drawDecoration(ctx: CanvasRenderingContext2D, kind: WallDecoration, x: number, y: number, w: number, h: number): void {
    if (kind === 'brazier') {
      drawBrazier(ctx, this.palette, x + w / 2, y, w, h);
    } else if ((PAINTINGS as readonly WallDecoration[]).includes(kind)) {
      // The library's old charts, in a bronze frame with dark ink for this fortress.
      const pw = w * 0.56;
      const ph = Math.min(h * 0.7, pw * 0.8);
      drawPainting(ctx, this.framed, kind as Painting, x + (w - pw) / 2, y + h * 0.12, pw, ph);
    }
  }

  /** The tower beside the maze, with its fire and the beam sweeping over the view (TH12). */
  landmark(scene: Scene): Landmark2D | null {
    const side = pharosSide2d(scene);
    const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE');
    if (!side || !entrance) {
      return null;
    }
    const p = this.palette;
    // On the 3D side (unless that is south: see pharosSide2d), level with the
    // entrance, drawn closer to the maze and smaller so it fits on screen.
    const half = 1.5 * TOWER_UNIT / 0.6;
    const x = side === 'west' ? -TOWER_OFF - 0.4 : side === 'east' ? scene.width + TOWER_OFF + 0.4 : entrance.x + 0.5;
    const y = side === 'north' ? -TOWER_OFF + 0.2 : entrance.y + 0.5;
    return {
      bounds: { x0: x - half, y0: y - 8.6 * TOWER_UNIT, x1: x + half, y1: y + 0.8 },
      draw: (ctx, t, time, motion, view) => {
        const fire = drawPharos(ctx, p, x * t, y * t, t * TOWER_UNIT, time, motion);
        drawBeam(ctx, p, fire, Math.hypot(view.w, view.h) * 1.5, time, motion);
      },
    };
  }

}
