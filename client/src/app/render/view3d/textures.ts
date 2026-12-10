import { CarpetEdges, drawCarpet } from '../canvas2d/library-art';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture } from 'three';
import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { cellNoise } from '../scene';
import { TilePainter, WallDecoration } from '../canvas2d/tile-painter';

const SIZE = 256;

/**
 * One cell of the library's old carpet (drawCarpet) on a transparent canvas:
 * the holes stay transparent, so with alphaTest the floor shows through.
 *
 * @param edges where the carpet's border runs
 * @param holes how ripped it is (see carpetLook)
 * @param seed details (see carpetLook)
 */
export function carpetTexture(p: ThemePalette, edges: CarpetEdges, holes: number, seed: number): Texture {
  const [c, ctx] = canvas(128);
  drawCarpet(ctx, p, 0, 0, 128, edges, holes, seed);
  return toTexture(c);
}

function canvas(size = SIZE): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement): Texture {
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Specks of grit, placed by hash so the texture is the same on every load. */
function grit(ctx: CanvasRenderingContext2D, color: string, count: number, salt: number): void {
  ctx.fillStyle = color;
  for (let k = 0; k < count; k++) {
    const s = 1 + Math.floor(cellNoise(k, salt, 3) * 3);
    ctx.fillRect(cellNoise(k, salt, 1) * SIZE, cellNoise(k, salt, 2) * SIZE, s, s);
  }
}

/**
 * Sandstone blocks for wall sides: three courses of staggered blocks.
 *
 * @param p the theme palette
 * @returns a texture for one wall side
 */
export function wallSideTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas();
  const rows = 3;
  const rowH = SIZE / rows;
  for (let r = 0; r < rows; r++) {
    const blocks = 2;
    const offset = (r % 2) * (SIZE / blocks / 2);
    for (let b = -1; b < blocks; b++) {
      const x = offset + b * (SIZE / blocks);
      ctx.fillStyle = mix(p.wallFace, p.wallTop, 0.25 + cellNoise(r, b, 5) * 0.35);
      ctx.fillRect(x + 3, r * rowH + 3, SIZE / blocks - 6, rowH - 6);
    }
  }
  ctx.strokeStyle = p.wallMortar;
  ctx.lineWidth = 6;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(SIZE, r * rowH);
    ctx.stroke();
  }
  grit(ctx, alpha(p.floorGap, 0.45), 500, 11);
  grit(ctx, alpha(p.wallLight, 0.25), 250, 12);
  return toTexture(c);
}

/**
 * The flat top of a wall: worn, lighter stone with a few joints.
 *
 * @param p the theme palette
 * @returns a texture for wall tops
 */
export function wallTopTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas();
  ctx.fillStyle = mix(p.wallTop, p.wallFace, 0.35);
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = p.wallMortar;
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, SIZE, SIZE);
  ctx.beginPath();
  ctx.moveTo(SIZE * 0.55, 0);
  ctx.lineTo(SIZE * 0.55, SIZE);
  ctx.stroke();
  grit(ctx, alpha(p.floorGap, 0.4), 400, 13);
  return toTexture(c);
}

/**
 * Four flagstones per cell with dark joints.
 *
 * @param p the theme palette
 * @returns a texture for one floor cell
 */
export function floorTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas();
  ctx.fillStyle = p.floorGap;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const half = SIZE / 2;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = mix(p.floor, p.floorLight, cellNoise(i, j, 21) * 0.45);
      ctx.fillRect(i * half + 4, j * half + 4, half - 8, half - 8);
    }
  }
  grit(ctx, alpha(p.floorGap, 0.5), 600, 14);
  grit(ctx, alpha(p.floorLight, 0.3), 200, 15);
  return toTexture(c);
}

/**
 * A see-through decal for a wall face, drawn by the theme's 2D painter so both
 * views show the same carving.
 *
 * @param painter the theme's painter
 * @param kind which decoration
 * @returns a transparent texture
 */
export function decalTexture(painter: TilePainter, kind: WallDecoration): Texture {
  const [c, ctx] = canvas(256); // 256 so carved and painted detail stays sharp up close
  painter.drawDecoration(ctx, kind, 0, 0, 256, 256);
  return toTexture(c);
}

/**
 * A soft round spot for glows (lamp flames, gems, loopholes), white so a
 * material colour can tint it.
 *
 * @returns a radial gradient texture
 */
export function glowTexture(): Texture {
  const [c, ctx] = canvas(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/**
 * A wall side painted by a drawing helper (relief, mural): bare stone with the
 * picture in the middle band.
 *
 * @param p the theme palette
 * @param draw draws the picture into the box it is given
 * @returns a texture for one wall side
 */
export function pictureWallTexture(p: ThemePalette,
                                   draw: (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void): Texture {
  const [c, ctx] = canvas();
  ctx.fillStyle = mix(p.wallFace, p.wallTop, 0.5);
  ctx.fillRect(0, 0, SIZE, SIZE);
  draw(ctx, 0, SIZE * 0.12, SIZE, SIZE * 0.8);
  return toTexture(c);
}
