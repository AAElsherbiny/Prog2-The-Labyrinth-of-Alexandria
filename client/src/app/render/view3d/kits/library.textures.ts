import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture } from 'three';
import { ThemePalette } from '../../../theme/theme';
import { alpha, mix } from '../../color';
import { drawBookcase, drawPanelling, drawPlanks, drawScrollRack } from '../../canvas2d/library-art';

/**
 * Textures for the Lost Library in 3D, painted with the same helpers as the 2D
 * view (library-art.ts), so a bookshelf looks like the same bookshelf in both.
 */

const SIZE = 256;

function paint(draw: (ctx: CanvasRenderingContext2D) => void): Texture {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  draw(ctx);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Three rows of books in a wooden case. */
export function shelfTexture(p: ThemePalette, seed: number): Texture {
  return paint((ctx) => drawBookcase(ctx, p, 0, 0, SIZE, SIZE, 3, seed));
}

/** Pigeonholes of rolled scrolls, five by four. */
export function scrollRackTexture(p: ThemePalette): Texture {
  return paint((ctx) => drawScrollRack(ctx, p, 0, 0, SIZE, SIZE, 5, 4, 17));
}

/** Wooden panelling (paintings and lamps hang on it as decals). */
export function panelTexture(p: ThemePalette): Texture {
  return paint((ctx) => {
    drawPanelling(ctx, p, 0, 0, SIZE, SIZE / 2);
    drawPanelling(ctx, p, 0, SIZE / 2, SIZE, SIZE / 2);
  });
}

/** A bookcase blackened by fire, with burnt holes. */
export function charredTexture(p: ThemePalette): Texture {
  return paint((ctx) => {
    drawBookcase(ctx, p, 0, 0, SIZE, SIZE, 3, 29);
    const g = ctx.createLinearGradient(0, SIZE, 0, 0);
    g.addColorStop(0, alpha(p.pit, 0.9));
    g.addColorStop(0.6, alpha(p.pit, 0.55));
    g.addColorStop(1, alpha(p.pit, 0.25));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = alpha(p.pit, 0.95);
    for (const [x, y, rx, ry] of [[60, 150, 34, 22], [170, 90, 26, 30], [190, 210, 40, 20]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = alpha(p.lanternGlow, 0.8); // embers
    for (const [x, y] of [[72, 160], [182, 98], [200, 214], [40, 230]]) {
      ctx.fillRect(x, y, 4, 4);
    }
  });
}

/** The top of a shelf: dark boards. */
export function woodTopTexture(p: ThemePalette): Texture {
  return paint((ctx) => {
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = p.wallMortar;
    ctx.lineWidth = 5;
    for (const y of [0, 85, 170, 256]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SIZE, y);
      ctx.stroke();
    }
    ctx.strokeStyle = alpha(mix(p.wallTop, p.wallLight, 0.4), 0.5);
    ctx.lineWidth = 2;
    for (const y of [40, 125, 210]) {
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.bezierCurveTo(90, y - 8, 170, y + 8, 246, y);
      ctx.stroke();
    }
  });
}

/** Floor boards. */
export function plankFloorTexture(p: ThemePalette): Texture {
  return paint((ctx) => drawPlanks(ctx, p, 0, 0, SIZE, SIZE, 3, 3, 5));
}
