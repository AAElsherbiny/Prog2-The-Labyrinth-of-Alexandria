import { ThemePalette } from '../../theme/theme';
import { alpha } from '../color';
import { Secret } from '../secret';
import { Scene, SceneCell, cellNoise, isWall } from '../scene';
import { shipwreckOf } from '../shipwreck';
import { glow } from './glow';
import { contactShadows } from './shading';
import {
  drawBrokenColumn, drawChest, drawCoralFace, drawFish, drawHoledFace, drawPearl, drawRuinFace, drawRuinTop, drawSand,
  drawCoralTop, drawRopeLadder, drawSeagrass, drawShell, drawShipwreck, drawTrench,
} from './sunken-art';
import { FURNITURE, TilePainter, WallDecoration, WallStyle } from './tile-painter';
import { drawVortex } from './vortex';
import { drawCoinStack } from './secret-art';

/** How the wall cell is split in the 3/4 view: the top, then the front face. */
const FACE = 0.42;
/** One floor cell in this many grows sea grass (it sways, so it is drawn in animated()). */
const GRASS_BELOW = 0.12;

/**
 * Terrain of the Sunken Alexandria (TH18, TH21): rippled sand with shells and
 * sea grass; drowned Greco-Roman walls with algae and barnacles, some broken
 * open with fish darting in the hole, some grown over with coral; broken
 * columns, treasure chests and one shipwreck standing in wall cells; a trench
 * for the well; an anchor line down from the surface at the entrance; a
 * sunlit opening at the exit; a pearl in an open clam for the gem.
 */
export class SunkenPainter implements TilePainter {
  constructor(readonly palette: ThemePalette) {}

  /** The toppling coin stack on the sea bed (EG3), spilled once stepped on. */
  secret(ctx: CanvasRenderingContext2D, secret: Secret, _cell: SceneCell, px: number, py: number, t: number): void {
    drawCoinStack(ctx, px, py, t, secret.found);
  }

  wallStyle(cell: SceneCell, scene: Scene): WallStyle {
    const ship = shipwreckOf(scene);
    if (ship && ship.bow.x === cell.x && ship.bow.y === cell.y) return 'ship-bow';
    if (ship && ship.stern.x === cell.x && ship.stern.y === cell.y) return 'ship-stern';
    const n = cellNoise(cell.x, cell.y, 71);
    if (n < 0.025) return 'chest'; // rare: treasure should feel like a find
    if (n < 0.075) return 'column';
    if (n < 0.17) return 'holed';
    if (n < 0.32) return 'coral';
    return 'ruin';
  }

  decorationOf(): WallDecoration | null {
    return null; // the drowned walls carry algae, holes and coral in their own art
  }

  drawDecoration(): void {
    // no decals in this theme
  }

  floor(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    drawSand(ctx, this.palette, px, py, t, t, cell.x, cell.y);
    if (cell.type === 'FLOOR' && cellNoise(cell.x, cell.y, 75) < 0.1) {
      drawShell(ctx, this.palette, px + t * (0.25 + cellNoise(cell.x, cell.y, 76) * 0.5), py + t * 0.7, t * 0.09,
        this.palette.accents[cellNoise(cell.x, cell.y, 77) < 0.5 ? 1 : 0] ?? this.palette.parchment);
    }
    contactShadows(ctx, cell, px, py, t, scene, this.palette.pit);
  }

  wall(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    const style = this.wallStyle(cell, scene);
    const seed = cell.x * 37 + cell.y;
    if (FURNITURE.has(style)) {
      if (style === 'ship-stern') {
        return; // the bow already drew the whole ship over both cells
      }
      this.floor(ctx, cell, px, py, t, scene);
      ctx.fillStyle = alpha(p.pit, 0.4);
      ctx.fillRect(px, py, t, t);
      if (style === 'column') {
        drawBrokenColumn(ctx, p, px + t / 2, py + t * 0.92, t * 1.5, seed);
      } else if (style === 'chest') {
        drawChest(ctx, p, px - t * 0.1, py, t * 1.2, t, seed);
      } else {
        this.ship(ctx, cell, px, py, t, scene, seed);
      }
      return;
    }
    const faceH = isWall(scene, cell.x, cell.y + 1) ? 0 : t * FACE;
    const topH = t - faceH;
    drawRuinTop(ctx, p, px, py, t, topH, seed);
    const edge = Math.max(1.5, t * 0.04);
    ctx.fillStyle = alpha(p.wallLight, 0.55); // lit edges where the top meets open water
    if (!isWall(scene, cell.x, cell.y - 1)) ctx.fillRect(px, py, t, edge);
    if (!isWall(scene, cell.x - 1, cell.y)) ctx.fillRect(px, py, edge, topH);
    if (!isWall(scene, cell.x + 1, cell.y)) ctx.fillRect(px + t - edge, py, edge, topH);
    if (faceH > 0) {
      const fy = py + topH;
      if (style === 'holed') drawHoledFace(ctx, p, px, fy, t, faceH, seed, false);
      else if (style === 'coral') drawCoralFace(ctx, p, px, fy, t, faceH, seed);
      else drawRuinFace(ctx, p, px, fy, t, faceH, seed);
    }
    if (style === 'coral') {
      drawCoralTop(ctx, p, px, py, t, topH, seed); // what the 3D view grows on top, seen from above
    }
  }

  well(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene);
    drawTrench(ctx, this.palette, px, py, t, t, cell.x * 37 + cell.y);
  }

  loophole(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    this.floor(ctx, cell, px, py, t, scene); // the current's vortex is animated()
  }

  /** The anchor line the diver came down, its anchor on the sand, light from the boat above. */
  entrance(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    glow(ctx, px + t / 2, py + t / 2, t * 0.6, p.exitLight, 0.35);
    ctx.strokeStyle = p.entrance;
    ctx.lineWidth = Math.max(1.5, t * 0.04);
    ctx.beginPath();
    ctx.moveTo(px + t * 0.6, py);
    ctx.lineTo(px + t * 0.55, py + t * 0.55);
    ctx.stroke();
    ctx.strokeStyle = p.wallMortar; // the anchor
    ctx.lineWidth = Math.max(1.5, t * 0.05);
    ctx.beginPath();
    ctx.moveTo(px + t * 0.55, py + t * 0.5);
    ctx.lineTo(px + t * 0.55, py + t * 0.78);
    ctx.moveTo(px + t * 0.38, py + t * 0.68);
    ctx.quadraticCurveTo(px + t * 0.55, py + t * 0.9, px + t * 0.72, py + t * 0.68);
    ctx.moveTo(px + t * 0.45, py + t * 0.56);
    ctx.lineTo(px + t * 0.65, py + t * 0.56);
    ctx.stroke();
  }

  /** A gap between two broken columns, sunlight pouring down through it. */
  exit(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene): void {
    const p = this.palette;
    this.floor(ctx, cell, px, py, t, scene);
    const light = ctx.createLinearGradient(0, py, 0, py + t);
    light.addColorStop(0, alpha(p.exitLight, 1));
    light.addColorStop(1, alpha(p.exitLight, 0.45));
    ctx.fillStyle = light;
    ctx.fillRect(px + t * 0.18, py, t * 0.64, t);
    for (const cx of [0.12, 0.88]) {
      drawBrokenColumn(ctx, p, px + t * cx, py + t * 0.95, t * 1.1, cell.x * 37 + cell.y + cx * 10);
    }
    drawRopeLadder(ctx, p, px + t / 2, py - t * 0.2, py + t * 0.9, t * 0.3);
  }

  animated(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number,
           scene: Scene, time: number, motion: boolean): void {
    const p = this.palette;
    if (cell.type === 'LOOPHOLE') {
      drawVortex(ctx, px, py, t, cell.x, cell.y, time, motion, { core: p.pit, swirl: p.loophole, edge: p.loopholeGlow });
    } else if (cell.type === 'EXIT') {
      glow(ctx, px + t / 2, py + t * 0.5, t * 2, p.exitLight, motion ? 0.45 + 0.1 * Math.sin(time / 500) : 0.5);
    } else if (cell.type === 'FLOOR' && cellNoise(cell.x, cell.y, 74) < GRASS_BELOW) {
      const sway = motion ? Math.sin(time / 900 + cell.x * 0.7 + cell.y) : 0;
      drawSeagrass(ctx, p, px + t * (0.3 + cellNoise(cell.x, cell.y, 73) * 0.4), py + t * 0.9, t * 0.55, sway,
        cell.x * 37 + cell.y);
    } else if (cell.type === 'WALL' && this.wallStyle(cell, scene) === 'holed' && !isWall(scene, cell.x, cell.y + 1)) {
      // two small fish darting in and out of the hole
      const fy = py + t * (1 - FACE);
      for (let k = 0; k < 2; k++) {
        const phase = time / (1400 + k * 500) + cellNoise(cell.x, cell.y, 140 + k) * 6;
        const out = motion ? Math.sin(phase) : 0.3;
        const dir: 1 | -1 = Math.cos(phase) >= 0 ? 1 : -1;
        drawFish(ctx, px + t * (0.5 + out * 0.32), fy + t * FACE * (0.45 + k * 0.25), t * (0.16 - k * 0.04),
          p.accents[k === 0 ? 2 : 3] ?? p.gem, dir, motion ? Math.sin(time / 90 + k) : 0);
      }
    }
  }

  gem(ctx: CanvasRenderingContext2D, px: number, py: number, t: number, time: number, motion: boolean): void {
    const p = this.palette;
    const bob = motion ? Math.sin(time / 380) * t * 0.03 : 0;
    const cx = px + t / 2;
    const cy = py + t * 0.55 + bob;
    const pulse = motion ? 0.45 + 0.15 * Math.sin(time / 600) : 0.5;
    glow(ctx, cx, cy, t * 0.75, p.gemLight, pulse);
    drawPearl(ctx, p, cx, cy, t * 0.13);
  }

  /** The wreck across the bow and stern cells, turned to lie along them. */
  private ship(ctx: CanvasRenderingContext2D, cell: SceneCell, px: number, py: number, t: number, scene: Scene,
               seed: number): void {
    const ship = shipwreckOf(scene);
    const across = ship && ship.stern.x === cell.x + 1; // stern to the right: lying east-west
    const stern = ship ? (scene.cells[ship.stern.y * scene.width + ship.stern.x] ?? null) : null;
    if (stern) {
      // the floor under the stern half (the stern cell itself draws nothing)
      const sx = stern.x * t;
      const sy = stern.y * t;
      this.floor(ctx, stern, sx, sy, t, scene);
      ctx.fillStyle = alpha(this.palette.pit, 0.4);
      ctx.fillRect(sx, sy, t, t);
    }
    if (across) {
      drawShipwreck(ctx, this.palette, px, py, t * 2, t, seed);
    } else {
      ctx.save();
      ctx.translate(px + t, py);
      ctx.rotate(Math.PI / 2); // lying north-south: draw it across, turned a quarter
      drawShipwreck(ctx, this.palette, 0, 0, t * 2, t, seed);
      ctx.restore();
    }
  }
}
