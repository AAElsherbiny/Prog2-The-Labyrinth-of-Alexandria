import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { cellNoise } from '../scene';

/**
 * Drawings for the Lighthouse of Pharos (TH12, TH18), shared by the 2D painter
 * and the 3D kit's textures. Every function draws into a box or at a foot
 * point it is given; details come from `seed` through cellNoise, never from
 * Math.random(), so a wall looks the same every time it is drawn.
 */

const TAU = Math.PI * 2;
const acc = (p: ThemePalette, i: number) => p.accents[i] ?? p.wallLight;
/** Accent indices (lighthouse.theme.ts). */
const BRONZE = 0;
const VERDIGRIS = 1;
const TERRACOTTA = 2;
const SEA = 3;
const MOON = 4;
const ROPE = 5;
const FIRE = 6;
const OPAL_RED = 7;

/** Big limestone ashlar blocks with thin joints, salt stains and a few chips. */
export function drawLimestoneFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                                  h: number, seed: number): void {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, p.wallFace);
  grad.addColorStop(1, mix(p.wallFace, p.floorGap, 0.55));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = alpha(p.wallMortar, 0.8);
  ctx.lineWidth = Math.max(1, w * 0.02);
  const rows = 2;
  for (let r = 0; r < rows; r++) {
    const ry = y + (h * r) / rows;
    if (r > 0) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
    }
    const jx = x + w * ((0.3 + (r % 2) * 0.4 + cellNoise(seed, r, 40) * 0.15) % 1);
    ctx.beginPath();
    ctx.moveTo(jx, ry);
    ctx.lineTo(jx, ry + h / rows);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(p.wallLight, 0.12); // salt bloom near the foot
  ctx.fillRect(x, y + h * 0.75, w, h * 0.25);
  drawWeathering(ctx, p, x, y, w, h, seed, 'face');
}

/**
 * Centuries of sea air on the stone, so the tower reads old and abandoned:
 * blocks of uneven tint, rust running down from old iron fixings, green-black
 * damp rising from the foot, salt crust, broken corners and cracks. All
 * placed by cellNoise from `seed`.
 *
 * @param where 'face' (rust drips and damp) or 'top' (lichen and puddle stains)
 */
export function drawWeathering(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number, seed: number, where: 'face' | 'top'): void {
  const rust = mix(acc(p, TERRACOTTA), '#5a3a22', 0.45);
  const s = Math.min(w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  // Uneven blocks: a few big patches, darker or browner.
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = alpha(cellNoise(seed, k, 50) < 0.5 ? p.wallMortar : rust, 0.12 + cellNoise(seed, k, 51) * 0.1);
    ctx.fillRect(x + cellNoise(seed, k, 52) * w * 0.7, y + cellNoise(seed, k, 53) * h * 0.6,
      w * (0.2 + cellNoise(seed, k, 54) * 0.3), h * (0.2 + cellNoise(seed, k, 55) * 0.3));
  }
  if (where === 'face') {
    // Rust: a stain under an iron stub, running down and fading.
    for (let k = 0; k < 2; k++) {
      const rx = x + (0.15 + cellNoise(seed, k, 56) * 0.7) * w;
      const ry = y + cellNoise(seed, k, 57) * h * 0.3;
      const len = h * (0.35 + cellNoise(seed, k, 58) * 0.5);
      const g = ctx.createLinearGradient(0, ry, 0, ry + len);
      g.addColorStop(0, alpha(rust, 0.5));
      g.addColorStop(1, alpha(rust, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(rx - w * 0.02, ry);
      ctx.lineTo(rx + w * 0.02, ry);
      ctx.lineTo(rx + w * 0.008, ry + len);
      ctx.lineTo(rx - w * 0.012, ry + len * 0.9);
      ctx.fill();
      ctx.fillStyle = alpha('#2a1a12', 0.9); // the iron stub
      ctx.fillRect(rx - w * 0.02, ry - h * 0.02, w * 0.04, h * 0.04);
    }
    // Damp rising from the foot: green-black, uneven top edge.
    const damp = ctx.createLinearGradient(0, y + h * 0.55, 0, y + h);
    damp.addColorStop(0, alpha('#26301e', 0));
    damp.addColorStop(1, alpha('#26301e', 0.6));
    ctx.fillStyle = damp;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let k = 0; k <= 6; k++) {
      ctx.lineTo(x + (k / 6) * w, y + h * (0.5 + cellNoise(seed, k, 59) * 0.25));
    }
    ctx.lineTo(x + w, y + h);
    ctx.fill();
  } else {
    // Lichen: grey-green and orange spots.
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = alpha(cellNoise(seed, k, 60) < 0.6 ? '#7d8a64' : '#b9813c', 0.35);
      ctx.beginPath();
      ctx.arc(x + cellNoise(seed, k, 61) * w, y + cellNoise(seed, k, 62) * h, s * (0.03 + cellNoise(seed, k, 63) * 0.05),
        0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Broken corners: a chunk gone from a block edge, in shadow, with a pale break.
  for (let k = 0; k < 2; k++) {
    const cx = x + (cellNoise(seed, k, 64) < 0.5 ? 0 : w);
    const cy = y + cellNoise(seed, k, 65) * h;
    const r = s * (0.05 + cellNoise(seed, k, 66) * 0.06);
    ctx.fillStyle = alpha(mix(p.wallFace, p.floorGap, 0.5), 0.75);
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + (cx === x ? r : -r) * 1.2, cy - r * 0.2);
    ctx.lineTo(cx + (cx === x ? r : -r) * 0.6, cy + r);
    ctx.lineTo(cx, cy + r * 0.8);
    ctx.fill();
    ctx.strokeStyle = alpha(p.wallLight, 0.45);
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.stroke();
  }
  // Cracks.
  ctx.strokeStyle = alpha(p.floorGap, 0.5);
  ctx.lineWidth = Math.max(0.8, s * 0.01);
  for (let k = 0; k < (s < 64 ? 1 : 2); k++) {
    let cx = x + cellNoise(seed, k, 67) * w;
    let cy = y + cellNoise(seed, k, 68) * h * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let step = 0; step < 4; step++) {
      cx += (cellNoise(seed, k * 4 + step, 69) - 0.5) * w * 0.15;
      cy += h * (0.08 + cellNoise(seed, k * 4 + step, 70) * 0.1);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  // Salt crust and pitting.
  ctx.fillStyle = alpha(p.wallLight, 0.35);
  for (let k = 0; k < 10; k++) {
    ctx.fillRect(x + cellNoise(seed, k, 71) * w, y + cellNoise(seed, k, 72) * h, Math.max(1, s * 0.02), Math.max(1, s * 0.02));
  }
  ctx.fillStyle = alpha(p.floorGap, 0.5);
  for (let k = 0; k < 14; k++) {
    ctx.fillRect(x + cellNoise(seed, k, 73) * w, y + cellNoise(seed, k, 74) * h, Math.max(1, s * 0.015), Math.max(1, s * 0.015));
  }
  ctx.restore();
}

/** The top of a wall: big pale blocks, moonlight on the north edge. */
export function drawLimestoneTop(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                                 h: number, seed: number): void {
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = alpha(p.wallMortar, 0.55);
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.beginPath();
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  const j = 0.35 + cellNoise(seed, 0, 43) * 0.3;
  ctx.moveTo(x + w * j, y);
  ctx.lineTo(x + w * j, y + h / 2);
  ctx.moveTo(x + w * ((j + 0.5) % 1), y + h / 2);
  ctx.lineTo(x + w * ((j + 0.5) % 1), y + h);
  ctx.stroke();
  drawWeathering(ctx, p, x, y, w, h, seed + 500, 'top');
  ctx.fillStyle = alpha(acc(p, MOON), 0.25);
  ctx.fillRect(x, y, w, Math.max(1, h * 0.08));
}

/** A tall narrow window with a round top, the moonlit sea and a sliver of moon seen through it. */
export function drawWindowFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number, seed: number): void {
  drawLimestoneFace(ctx, p, x, y, w, h, seed);
  const ww = w * 0.24;
  const wx = x + (w - ww) / 2;
  const top = y + h * 0.14;
  const bottom = y + h * 0.82;
  const opening = new Path2D();
  opening.moveTo(wx, bottom);
  opening.lineTo(wx, top + ww / 2);
  opening.arc(wx + ww / 2, top + ww / 2, ww / 2, Math.PI, 0);
  opening.lineTo(wx + ww, bottom);
  opening.closePath();
  ctx.save();
  ctx.clip(opening);
  const sky = ctx.createLinearGradient(0, top, 0, bottom);
  sky.addColorStop(0, '#0b1426');
  sky.addColorStop(0.55, '#1a2a44');
  sky.addColorStop(0.56, acc(p, SEA));
  sky.addColorStop(1, mix(acc(p, SEA), p.pit, 0.6));
  ctx.fillStyle = sky;
  ctx.fillRect(wx, top, ww, bottom - top);
  ctx.fillStyle = alpha(acc(p, MOON), 0.85); // the moon's path on the water
  for (let k = 0; k < 4; k++) {
    const ly = top + (bottom - top) * (0.62 + k * 0.09);
    ctx.fillRect(wx + ww * (0.35 - k * 0.04), ly, ww * (0.3 + k * 0.08), Math.max(1, h * 0.012));
  }
  ctx.beginPath(); // a crescent moon, high
  ctx.arc(wx + ww * 0.62, top + (bottom - top) * 0.25, ww * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = alpha(p.wallLight, 0.45);
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.stroke(opening);
  ctx.fillStyle = mix(p.wallFace, p.wallLight, 0.3); // the sill
  ctx.fillRect(wx - w * 0.04, bottom, ww + w * 0.08, Math.max(1.5, h * 0.05));
}

/** A round arch that was bricked up with smaller stones, its voussoirs still showing. */
export function drawArchFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                             h: number, seed: number): void {
  drawLimestoneFace(ctx, p, x, y, w, h, seed);
  const cx = x + w / 2;
  const r = w * 0.36;
  const spring = y + h * 0.5;
  ctx.fillStyle = mix(p.wallFace, p.floorGap, 0.35); // the infill, darker
  ctx.beginPath();
  ctx.moveTo(cx - r, y + h);
  ctx.lineTo(cx - r, spring);
  ctx.arc(cx, spring, r, Math.PI, 0);
  ctx.lineTo(cx + r, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = alpha(p.wallMortar, 0.7);
  ctx.lineWidth = Math.max(1, w * 0.012);
  const course = h * 0.12;
  for (let k = 0; y + h - k * course > spring - r; k++) {
    const ry = y + h - k * course;
    ctx.beginPath();
    ctx.moveTo(cx - r, ry);
    ctx.lineTo(cx + r, ry);
    ctx.stroke();
    for (let j = 0; j < 4; j++) {
      const jx = cx - r + ((j + (k % 2) * 0.5) / 4) * 2 * r;
      ctx.beginPath();
      ctx.moveTo(jx, ry);
      ctx.lineTo(jx, ry - course);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = alpha(p.wallLight, 0.5); // the voussoirs
  ctx.lineWidth = Math.max(1.5, w * 0.05);
  ctx.beginPath();
  ctx.arc(cx, spring, r + w * 0.03, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = alpha(p.wallMortar, 0.8);
  ctx.lineWidth = Math.max(1, w * 0.012);
  for (let k = 1; k < 8; k++) {
    const a = Math.PI + (k / 8) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - w * 0.0), spring + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a) * (r + w * 0.06), spring + Math.sin(a) * (r + w * 0.06));
    ctx.stroke();
  }
  ctx.fillStyle = mix(p.wallFace, p.wallLight, 0.4); // keystone
  ctx.fillRect(cx - w * 0.04, spring - r - w * 0.07, w * 0.08, w * 0.1);
}

/** A bronze brazier bowl on an iron bracket; the fire is animated by the painter. */
export function drawBrazier(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, y: number, w: number,
                            h: number): void {
  ctx.fillStyle = p.wallMortar; // bracket
  ctx.fillRect(cx - w * 0.015, y + h * 0.35, w * 0.03, h * 0.4);
  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.75);
  ctx.lineTo(cx - w * 0.08, y + h * 0.4);
  ctx.lineTo(cx + w * 0.08, y + h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = acc(p, BRONZE); // bowl
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.33, w * 0.13, w * 0.07, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = alpha(acc(p, FIRE), 0.9); // embers
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.33, w * 0.11, w * 0.025, 0, 0, TAU);
  ctx.fill();
}

/** Split logs stacked for the beacon fire: round ends showing, a few lying across. */
export function drawFirewood(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, size: number,
                             seed: number): void {
  const bark = mix(acc(p, ROPE), p.wallMortar, 0.45);
  const wood = mix(acc(p, ROPE), p.parchment, 0.35);
  const r = size * 0.075;
  const rows = [5, 4, 3, 2];
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const lx = cx + (i - (n - 1) / 2) * r * 2.05 + (cellNoise(seed, row * 7 + i, 44) - 0.5) * r * 0.3;
      const ly = foot - r - row * r * 1.75;
      ctx.fillStyle = bark;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.arc(lx, ly, r * 0.75, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = alpha(bark, 0.7); // growth rings
      ctx.lineWidth = Math.max(0.6, r * 0.12);
      ctx.beginPath();
      ctx.arc(lx, ly, r * 0.4, 0, TAU);
      ctx.stroke();
    }
  });
  ctx.strokeStyle = bark; // two logs leaning on the stack
  ctx.lineWidth = r * 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.4, foot - r);
  ctx.lineTo(cx - size * 0.2, foot - size * 0.45);
  ctx.moveTo(cx + size * 0.42, foot - r * 0.8);
  ctx.lineTo(cx + size * 0.3, foot - size * 0.38);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** A wooden hoist: an A-frame with a pulley wheel, the rope down to a basket of fuel. */
export function drawHoist(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, size: number): void {
  const wood = mix(acc(p, ROPE), p.wallMortar, 0.35);
  ctx.strokeStyle = wood;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.35, foot);
  ctx.lineTo(cx, foot - size * 0.95);
  ctx.lineTo(cx + size * 0.35, foot);
  ctx.moveTo(cx - size * 0.2, foot - size * 0.42);
  ctx.lineTo(cx + size * 0.2, foot - size * 0.42);
  ctx.moveTo(cx, foot - size * 0.95);
  ctx.lineTo(cx + size * 0.3, foot - size * 0.95); // the arm
  ctx.stroke();
  ctx.lineCap = 'butt';
  const wx = cx + size * 0.3;
  const wy = foot - size * 0.9;
  ctx.fillStyle = acc(p, BRONZE); // pulley wheel
  ctx.beginPath();
  ctx.arc(wx, wy, size * 0.07, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.wallMortar;
  ctx.beginPath();
  ctx.arc(wx, wy, size * 0.025, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = acc(p, ROPE); // rope down to the basket, and its other end tied off
  ctx.lineWidth = Math.max(1, size * 0.015);
  ctx.beginPath();
  ctx.moveTo(wx + size * 0.07, wy);
  ctx.lineTo(wx + size * 0.07, foot - size * 0.32);
  ctx.moveTo(wx - size * 0.07, wy);
  ctx.lineTo(cx - size * 0.18, foot - size * 0.42);
  ctx.stroke();
  const bx = wx + size * 0.07;
  const by = foot - size * 0.32;
  ctx.fillStyle = mix(acc(p, ROPE), p.parchment, 0.2); // wicker basket with logs in it
  ctx.beginPath();
  ctx.moveTo(bx - size * 0.13, by);
  ctx.lineTo(bx + size * 0.13, by);
  ctx.lineTo(bx + size * 0.1, by + size * 0.18);
  ctx.lineTo(bx - size * 0.1, by + size * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = alpha(p.wallMortar, 0.5);
  ctx.lineWidth = Math.max(0.6, size * 0.008);
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(bx - size * 0.12, by + k * size * 0.045);
    ctx.lineTo(bx + size * 0.12, by + k * size * 0.045);
    ctx.stroke();
  }
  ctx.fillStyle = mix(acc(p, ROPE), p.wallMortar, 0.5);
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.arc(bx - size * 0.06 + k * size * 0.06, by - size * 0.01, size * 0.03, 0, TAU);
    ctx.fill();
  }
}

/**
 * A bronze Triton on a stone plinth, green with age: a man's body above a
 * coiling fish tail, blowing a conch shell held up in one hand.
 */
export function drawTriton(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, size: number): void {
  const bronze = mix(acc(p, BRONZE), acc(p, VERDIGRIS), 0.55);
  const dark = mix(bronze, p.pit, 0.45);
  const light = mix(bronze, acc(p, MOON), 0.35);
  ctx.fillStyle = p.wallTop; // plinth
  ctx.fillRect(cx - size * 0.2, foot - size * 0.16, size * 0.4, size * 0.16);
  ctx.fillStyle = alpha(p.wallLight, 0.35);
  ctx.fillRect(cx - size * 0.2, foot - size * 0.16, size * 0.4, Math.max(1, size * 0.02));
  const base = foot - size * 0.16;
  ctx.fillStyle = dark; // the tail, coiled at the foot, fluke up behind
  ctx.beginPath();
  ctx.ellipse(cx, base - size * 0.06, size * 0.16, size * 0.07, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = bronze;
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.02, base - size * 0.08);
  ctx.quadraticCurveTo(cx + size * 0.2, base - size * 0.2, cx + size * 0.04, base - size * 0.36);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = dark; // the fluke
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.12, base - size * 0.12);
  ctx.lineTo(cx + size * 0.28, base - size * 0.22);
  ctx.lineTo(cx + size * 0.2, base - size * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = bronze; // torso
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.06, base - size * 0.34);
  ctx.lineTo(cx - size * 0.11, base - size * 0.6);
  ctx.lineTo(cx + size * 0.11, base - size * 0.6);
  ctx.lineTo(cx + size * 0.07, base - size * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light; // moonlit chest
  ctx.fillRect(cx - size * 0.09, base - size * 0.58, size * 0.05, size * 0.2);
  ctx.strokeStyle = bronze; // arms: one holds the conch up to the mouth, one rests on the tail
  ctx.lineWidth = size * 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.09, base - size * 0.57);
  ctx.lineTo(cx + size * 0.16, base - size * 0.68);
  ctx.lineTo(cx + size * 0.06, base - size * 0.74);
  ctx.moveTo(cx - size * 0.09, base - size * 0.57);
  ctx.lineTo(cx - size * 0.14, base - size * 0.4);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = bronze; // head and beard
  ctx.beginPath();
  ctx.arc(cx, base - size * 0.67, size * 0.06, 0, TAU);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.05, base - size * 0.65);
  ctx.lineTo(cx, base - size * 0.58);
  ctx.lineTo(cx + size * 0.05, base - size * 0.65);
  ctx.fill();
  ctx.fillStyle = light; // the conch, spiralled
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.04, base - size * 0.72);
  ctx.lineTo(cx + size * 0.2, base - size * 0.86);
  ctx.lineTo(cx + size * 0.12, base - size * 0.7);
  ctx.closePath();
  ctx.fill();
}

/** A coil of heavy rope, an anchor leaning on the wall and a stone mooring post. */
export function drawRopes(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, size: number): void {
  const iron = mix(p.wallMortar, acc(p, SEA), 0.25);
  ctx.strokeStyle = iron; // the anchor, leaning
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.save();
  ctx.translate(cx - size * 0.2, foot - size * 0.05);
  ctx.rotate(-0.25);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -size * 0.7);
  ctx.moveTo(-size * 0.12, -size * 0.58);
  ctx.lineTo(size * 0.12, -size * 0.58);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -size * 0.12, size * 0.16, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -size * 0.74, size * 0.04, 0, TAU);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = mix(p.wallTop, p.wallFace, 0.3); // mooring post
  ctx.fillRect(cx + size * 0.18, foot - size * 0.36, size * 0.14, size * 0.36);
  ctx.beginPath();
  ctx.ellipse(cx + size * 0.25, foot - size * 0.36, size * 0.1, size * 0.04, 0, 0, TAU);
  ctx.fill();
  const rope = acc(p, ROPE); // the coil: stacked ellipses
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = k % 2 ? rope : mix(rope, p.wallMortar, 0.25);
    ctx.lineWidth = Math.max(1.5, size * 0.035);
    ctx.beginPath();
    ctx.ellipse(cx + size * 0.02, foot - size * (0.05 + k * 0.035), size * (0.2 - k * 0.025), size * 0.07, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.strokeStyle = rope; // and up round the post
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.15, foot - size * 0.15);
  ctx.quadraticCurveTo(cx + size * 0.2, foot - size * 0.3, cx + size * 0.25, foot - size * 0.28);
  ctx.stroke();
}

/** A flight of stone steps climbing to nowhere, broken off at the top. */
export function drawStairs(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, size: number,
                           seed: number): void {
  const steps = 6;
  const sw = size * 0.6;
  const rise = size * 0.13;
  for (let k = 0; k < steps; k++) {
    const y = foot - (k + 1) * rise;
    const x = cx - sw / 2 + k * size * 0.025;
    const brokenBy = k === steps - 1 ? cellNoise(seed, 0, 46) * 0.4 : 0;
    ctx.fillStyle = mix(p.wallFace, p.wallTop, 0.25);
    ctx.fillRect(x, y, sw * (1 - brokenBy), rise); // riser
    ctx.fillStyle = mix(p.wallTop, p.wallLight, 0.15);
    ctx.fillRect(x, y - rise * 0.25, sw * (1 - brokenBy), rise * 0.25); // tread
  }
  ctx.fillStyle = p.wallFace; // the side wall of the flight, jagged where it broke
  ctx.beginPath();
  ctx.moveTo(cx + sw / 2 + steps * size * 0.025, foot);
  ctx.lineTo(cx + sw / 2 + steps * size * 0.025, foot - steps * rise);
  ctx.lineTo(cx + sw / 2 + size * 0.05, foot - steps * rise + rise * 0.4);
  ctx.lineTo(cx + sw / 2 + size * 0.1, foot - steps * rise * 0.7);
  ctx.lineTo(cx + sw / 2, foot - steps * rise * 0.55);
  ctx.lineTo(cx + sw / 2, foot);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.wallTop; // fallen blocks at the foot
  ctx.fillRect(cx - size * 0.42, foot - size * 0.08, size * 0.12, size * 0.08);
  ctx.fillRect(cx + size * 0.35, foot - size * 0.06, size * 0.1, size * 0.06);
}

/** The well (TH14): an open trapdoor, its hatch thrown back, a ladder going down into black. */
export function drawTrapdoor(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, t: number): void {
  const hole = t * 0.56;
  const hx = x + (t - hole) / 2;
  const hy = y + t * 0.3;
  ctx.fillStyle = p.wellRim; // the frame
  ctx.fillRect(hx - t * 0.05, hy - t * 0.05, hole + t * 0.1, hole + t * 0.1);
  ctx.fillStyle = p.pit;
  ctx.fillRect(hx, hy, hole, hole);
  const fall = ctx.createLinearGradient(0, hy, 0, hy + hole); // a little light on the far side
  fall.addColorStop(0, alpha(p.wellRim, 0.45));
  fall.addColorStop(0.35, alpha(p.pit, 0));
  ctx.fillStyle = fall;
  ctx.fillRect(hx, hy, hole, hole);
  ctx.strokeStyle = mix(p.wellRim, p.wallMortar, 0.2); // the ladder's top rungs
  ctx.lineWidth = Math.max(1, t * 0.025);
  ctx.beginPath();
  ctx.moveTo(hx + hole * 0.3, hy);
  ctx.lineTo(hx + hole * 0.3, hy + hole * 0.6);
  ctx.moveTo(hx + hole * 0.7, hy);
  ctx.lineTo(hx + hole * 0.7, hy + hole * 0.6);
  for (let k = 1; k < 4; k++) {
    ctx.moveTo(hx + hole * 0.3, hy + k * hole * 0.15);
    ctx.lineTo(hx + hole * 0.7, hy + k * hole * 0.15);
  }
  ctx.stroke();
  const hatch = mix(p.wellRim, p.parchment, 0.15); // the hatch, thrown back (seen edge-on, above the hole)
  ctx.fillStyle = hatch;
  ctx.fillRect(hx - t * 0.03, hy - t * 0.3, hole + t * 0.06, t * 0.22);
  ctx.strokeStyle = alpha(p.wallMortar, 0.6);
  ctx.lineWidth = Math.max(1, t * 0.015);
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(hx - t * 0.03 + (k * (hole + t * 0.06)) / 4, hy - t * 0.3);
    ctx.lineTo(hx - t * 0.03 + (k * (hole + t * 0.06)) / 4, hy - t * 0.08);
    ctx.stroke();
  }
  ctx.fillStyle = p.wallMortar; // iron straps and ring
  ctx.fillRect(hx - t * 0.03, hy - t * 0.25, hole + t * 0.06, Math.max(1, t * 0.025));
  ctx.fillRect(hx - t * 0.03, hy - t * 0.14, hole + t * 0.06, Math.max(1, t * 0.025));
}

/**
 * The entrance: wet stone steps coming up out of the sea, where the explorer
 * climbed out of the sunken city (story chapter 3 to 4).
 */
export function drawLanding(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, t: number,
                            time: number, motion: boolean): void {
  const water = ctx.createLinearGradient(0, y + t * 0.5, 0, y + t);
  water.addColorStop(0, acc(p, SEA));
  water.addColorStop(1, mix(acc(p, SEA), p.pit, 0.6));
  ctx.fillStyle = water;
  ctx.fillRect(x + t * 0.12, y + t * 0.52, t * 0.76, t * 0.4);
  for (let k = 0; k < 3; k++) { // steps going down into it
    ctx.fillStyle = mix(p.wallTop, p.floorGap, k * 0.25);
    ctx.fillRect(x + t * 0.12, y + t * (0.16 + k * 0.12), t * 0.76, t * 0.12);
    ctx.fillStyle = alpha(p.wallLight, 0.3 - k * 0.08);
    ctx.fillRect(x + t * 0.12, y + t * (0.16 + k * 0.12), t * 0.76, Math.max(1, t * 0.02));
  }
  const wave = motion ? Math.sin(time / 600) * t * 0.02 : 0; // moonlight rippling on the water
  ctx.fillStyle = alpha(acc(p, MOON), 0.55);
  for (let k = 0; k < 3; k++) {
    ctx.fillRect(x + t * (0.3 + k * 0.12) + wave * (k - 1), y + t * (0.62 + k * 0.08), t * 0.16, Math.max(1, t * 0.015));
  }
  ctx.fillStyle = alpha(acc(p, SEA), 0.4); // wet footprints up the steps
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.ellipse(x + t * (0.45 + (k % 2) * 0.12), y + t * (0.4 - k * 0.12), t * 0.03, t * 0.05, 0, 0, TAU);
    ctx.fill();
  }
}

/** The exit: a great arched sea gate, the moonlit night beyond. */
export function drawSeaGate(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, t: number): void {
  const jamb = t * 0.16;
  const ow = t - 2 * jamb;
  const spring = y + t * 0.42;
  const opening = new Path2D();
  opening.moveTo(x + jamb, y + t);
  opening.lineTo(x + jamb, spring);
  opening.arc(x + t / 2, spring, ow / 2, Math.PI, 0);
  opening.lineTo(x + t - jamb, y + t);
  opening.closePath();
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y + t * 0.05, t, t * 0.95);
  const night = ctx.createLinearGradient(0, y + t * 0.1, 0, y + t);
  night.addColorStop(0, p.exitLight);
  night.addColorStop(1, alpha(p.exitLight, 0.3));
  ctx.fillStyle = night;
  ctx.fill(opening);
  ctx.strokeStyle = alpha(p.wallLight, 0.7);
  ctx.lineWidth = Math.max(1.5, t * 0.04);
  ctx.stroke(opening);
  ctx.fillStyle = p.wallMortar; // portcullis teeth, raised
  for (let k = 1; k < 5; k++) {
    ctx.fillRect(x + jamb + (k * ow) / 5 - t * 0.01, spring - ow * 0.45, Math.max(1, t * 0.02), t * 0.08);
  }
}

/**
 * The sea opal (the lighthouse's gem): a pear-cut black opal, its point to the
 * left. Deep blue body with patches of green fire, a flash of deep red near
 * the top, pale facet lines and two bright facets catching the light. The
 * colours drift slowly with `time` (0 holds them still), like an opal turned
 * in the hand.
 *
 * @param cx centre of the stone
 * @param t the cell size (the stone is about half a cell long)
 */
export function drawOpal(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, cy: number, t: number,
                         time: number): void {
  const w = t * 0.3; // half length
  const h = t * 0.2; // half height
  const pear = new Path2D();
  pear.moveTo(cx - w, cy + h * 0.1); // the point
  pear.quadraticCurveTo(cx - w * 0.2, cy - h * 1.15, cx + w * 0.45, cy - h);
  pear.bezierCurveTo(cx + w * 1.05, cy - h * 0.85, cx + w * 1.05, cy + h * 0.9, cx + w * 0.4, cy + h);
  pear.quadraticCurveTo(cx - w * 0.25, cy + h * 1.05, cx - w, cy + h * 0.1);
  pear.closePath();
  ctx.save();
  ctx.fillStyle = p.gemDark;
  ctx.fill(pear);
  ctx.clip(pear);
  const drift = time / 1800;
  const patch = (x: number, y: number, rx: number, ry: number, colour: string, strength: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, alpha(colour, strength));
    g.addColorStop(1, alpha(colour, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  // Play of colour: green fire over most of the stone, deeper blue at the point, red near the top right.
  patch(cx - w * 0.55, cy + h * 0.1, w * 0.5, h * 0.8, '#1d3fb0', 0.9);
  patch(cx + w * (0.25 + Math.sin(drift) * 0.08), cy + h * 0.25, w * 0.55, h * 0.7, p.gem, 0.95);
  patch(cx - w * (0.15 + Math.cos(drift * 1.3) * 0.06), cy - h * 0.45, w * 0.45, h * 0.45, p.gem, 0.8);
  patch(cx + w * 0.05, cy + h * 0.75, w * 0.4, h * 0.3, p.gemLight, 0.45);
  patch(cx + w * 0.45, cy - h * 0.6, w * 0.3, h * 0.35, acc(p, OPAL_RED), 0.9 + Math.sin(drift * 1.7) * 0.1);
  ctx.strokeStyle = alpha('#ffffff', 0.22); // facet lines from the table to the girdle
  ctx.lineWidth = Math.max(0.6, t * 0.008);
  for (const [x, y] of [[-1, 0.1], [-0.2, -1.05], [0.6, -0.95], [0.95, 0], [0.55, 0.95], [-0.25, 1.0]]) {
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.15, cy);
    ctx.lineTo(cx + w * x, cy + h * y);
    ctx.stroke();
  }
  ctx.fillStyle = alpha('#ffffff', 0.8); // two facets catching the light
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.55, cy - h * 0.35);
  ctx.lineTo(cx + w * 0.85, cy - h * 0.15);
  ctx.lineTo(cx + w * 0.6, cy + h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = alpha('#ffffff', 0.5);
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.62, cy + h * 0.3);
  ctx.lineTo(cx + w * 0.82, cy + h * 0.2);
  ctx.lineTo(cx + w * 0.7, cy + h * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = alpha(p.gemLight, 0.35); // the girdle's edge
  ctx.lineWidth = Math.max(0.8, t * 0.012);
  ctx.stroke(pear);
}

/**
 * The Lighthouse of Pharos in the 3/4 view (TH12), standing on its rocky islet
 * in the sea: the great square tier (windows, a door, a Triton on each front
 * corner), the octagonal tier, the round tier, the lantern room with its fire,
 * and a statue on top. Moonlight from the left. About 7 units tall.
 *
 * @param cx centre of the tower's foot, in pixels
 * @param foot y of the tower's foot
 * @param u one unit (a maze cell) in pixels
 * @returns where the fire is, for the beam
 */
export function drawPharos(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, foot: number, u: number,
                           time: number, motion: boolean): { x: number; y: number } {
  const stone = p.wallTop;
  const shadowSide = mix(stone, p.pit, 0.55);
  const litSide = mix(stone, acc(p, MOON), 0.3);
  // The sea round the islet, and the islet's rocks.
  const sea = ctx.createRadialGradient(cx, foot, u * 0.5, cx, foot, u * 2.4);
  sea.addColorStop(0, alpha(acc(p, SEA), 0.9));
  sea.addColorStop(1, alpha(acc(p, SEA), 0));
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.ellipse(cx, foot + u * 0.1, u * 2.4, u * 1.1, 0, 0, TAU);
  ctx.fill();
  const swell = motion ? Math.sin(time / 900) * u * 0.04 : 0;
  ctx.strokeStyle = alpha(acc(p, MOON), 0.35); // foam
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.ellipse(cx, foot + u * 0.12, u * 1.55 + swell, u * 0.55 + swell * 0.4, 0, 0, TAU);
  ctx.stroke();
  for (let k = 0; k < 14; k++) { // rocks round the foot, dark, the top edges moonlit
    const a = (k / 14) * TAU + cellNoise(k, 1, 48) * 0.3;
    const rx = cx + Math.cos(a) * u * 1.25;
    const ry = foot + Math.sin(a) * u * 0.42;
    const r = u * (0.12 + cellNoise(k, 2, 48) * 0.12);
    ctx.fillStyle = mix(p.wallFace, p.pit, 0.4);
    ctx.beginPath();
    ctx.ellipse(rx, ry, r * 1.4, r, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = alpha(acc(p, MOON), 0.3);
    ctx.beginPath();
    ctx.ellipse(rx - r * 0.3, ry - r * 0.4, r * 0.7, r * 0.3, 0, 0, TAU);
    ctx.fill();
  }
  // Tier 1: the square base, its top seen as a band, its front face with windows.
  const w1 = u * 2.2;
  const h1 = u * 3.0;
  const top1 = foot - h1;
  ctx.fillStyle = mix(stone, p.wallLight, 0.15);
  ctx.fillRect(cx - w1 / 2, top1 - u * 0.35, w1, u * 0.35);
  const face = ctx.createLinearGradient(cx - w1 / 2, 0, cx + w1 / 2, 0);
  face.addColorStop(0, litSide);
  face.addColorStop(1, shadowSide);
  ctx.fillStyle = face;
  ctx.fillRect(cx - w1 / 2, top1, w1, h1);
  ctx.strokeStyle = alpha(p.wallMortar, 0.35); // courses
  ctx.lineWidth = Math.max(0.6, u * 0.012);
  for (let k = 1; k < 10; k++) {
    ctx.beginPath();
    ctx.moveTo(cx - w1 / 2, top1 + (k * h1) / 10);
    ctx.lineTo(cx + w1 / 2, top1 + (k * h1) / 10);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row++) { // windows; a few lit from inside
    for (let col = 0; col < 4; col++) {
      const wx = cx - w1 / 2 + w1 * (0.15 + col * 0.23);
      const wy = top1 + h1 * (0.1 + row * 0.2);
      const lit = cellNoise(row, col, 47) < 0.3;
      ctx.fillStyle = lit ? alpha(acc(p, FIRE), 0.85) : p.pit;
      ctx.fillRect(wx, wy, u * 0.09, u * 0.22);
    }
  }
  ctx.fillStyle = p.pit; // the door
  ctx.beginPath();
  ctx.moveTo(cx - u * 0.18, foot);
  ctx.lineTo(cx - u * 0.18, foot - u * 0.45);
  ctx.arc(cx, foot - u * 0.45, u * 0.18, Math.PI, 0);
  ctx.lineTo(cx + u * 0.18, foot);
  ctx.fill();
  ctx.fillStyle = mix(stone, p.wallLight, 0.3); // parapet with crenels
  for (let k = 0; k < 9; k++) {
    if (k % 2 === 0) ctx.fillRect(cx - w1 / 2 + (k * w1) / 9, top1 - u * 0.5, w1 / 9, u * 0.17);
  }
  for (const side of [-1, 1]) { // Tritons on the front corners, blowing their conches
    drawTriton(ctx, p, cx + side * (w1 / 2 - u * 0.12), top1 - u * 0.3, u * 0.55);
  }
  // Tier 2: octagonal, three faces seen.
  const w2 = u * 1.4;
  const h2 = u * 2.0;
  const top2 = top1 - u * 0.35 - h2;
  const side2 = w2 * 0.25;
  ctx.fillStyle = mix(stone, p.wallLight, 0.15);
  ctx.beginPath();
  ctx.ellipse(cx, top2, w2 / 2, u * 0.16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = litSide;
  ctx.fillRect(cx - w2 / 2, top2, side2, h2);
  ctx.fillStyle = mix(litSide, shadowSide, 0.4);
  ctx.fillRect(cx - w2 / 2 + side2, top2, w2 - 2 * side2, h2);
  ctx.fillStyle = shadowSide;
  ctx.fillRect(cx + w2 / 2 - side2, top2, side2, h2);
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = cellNoise(k, 5, 47) < 0.5 ? alpha(acc(p, FIRE), 0.8) : p.pit;
    ctx.fillRect(cx - u * 0.04, top2 + h2 * (0.15 + k * 0.28), u * 0.08, u * 0.2);
  }
  // Tier 3: round.
  const w3 = u * 0.9;
  const h3 = u * 1.2;
  const top3 = top2 - u * 0.12 - h3;
  ctx.fillStyle = mix(stone, p.wallLight, 0.2);
  ctx.beginPath();
  ctx.ellipse(cx, top2 - u * 0.04, w2 * 0.38, u * 0.12, 0, 0, TAU);
  ctx.fill();
  const round = ctx.createLinearGradient(cx - w3 / 2, 0, cx + w3 / 2, 0);
  round.addColorStop(0, litSide);
  round.addColorStop(0.35, mix(litSide, stone, 0.5));
  round.addColorStop(1, shadowSide);
  ctx.fillStyle = round;
  ctx.fillRect(cx - w3 / 2, top3, w3, h3);
  // The lantern room: columns round the fire, a small dome, the statue.
  const fireY = top3 - u * 0.32;
  const flicker = motion ? 0.85 + 0.15 * Math.sin(time / 80) * Math.sin(time / 31) : 1;
  const fire = ctx.createRadialGradient(cx, fireY, 0, cx, fireY, u * 1.6 * flicker);
  fire.addColorStop(0, alpha(p.lampFlame, 0.95));
  fire.addColorStop(0.25, alpha(acc(p, FIRE), 0.55));
  fire.addColorStop(1, alpha(acc(p, FIRE), 0));
  ctx.fillStyle = fire;
  ctx.fillRect(cx - u * 1.6, fireY - u * 1.6, u * 3.2, u * 3.2);
  ctx.fillStyle = mix(stone, p.pit, 0.3);
  for (const k of [-1, -0.35, 0.35, 1]) {
    ctx.fillRect(cx + k * w3 * 0.42 - u * 0.03, top3 - u * 0.55, u * 0.06, u * 0.55);
  }
  ctx.fillStyle = p.lampFlame; // the flames themselves
  ctx.beginPath();
  ctx.moveTo(cx - u * 0.2, top3);
  ctx.quadraticCurveTo(cx - u * 0.1, fireY - u * 0.15 * flicker, cx, fireY - u * 0.25 * flicker);
  ctx.quadraticCurveTo(cx + u * 0.1, fireY - u * 0.1, cx + u * 0.2, top3);
  ctx.fill();
  ctx.fillStyle = mix(stone, p.wallLight, 0.2); // dome
  ctx.beginPath();
  ctx.ellipse(cx, top3 - u * 0.55, w3 * 0.5, u * 0.22, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = mix(acc(p, BRONZE), acc(p, VERDIGRIS), 0.4); // the statue on the top, arm raised
  ctx.fillRect(cx - u * 0.05, top3 - u * 1.12, u * 0.1, u * 0.36);
  ctx.beginPath();
  ctx.arc(cx, top3 - u * 1.18, u * 0.06, 0, TAU);
  ctx.fill();
  ctx.fillRect(cx + u * 0.04, top3 - u * 1.3, u * 0.03, u * 0.2);
  return { x: cx, y: fireY };
}

/**
 * The beacon's light sweeping round (TH12): a soft wedge of light turning
 * about the fire, over the whole view. It only adds a haze; it never shows
 * cells the player has not seen (they are not drawn at all).
 *
 * @param reach how far the wedge reaches, in pixels
 */
export function drawBeam(ctx: CanvasRenderingContext2D, p: ThemePalette, fire: { x: number; y: number }, reach: number,
                         time: number, motion: boolean): void {
  const angle = motion ? time / 2600 : Math.PI * 0.4;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Three nested wedges of falling strength give the beam soft edges.
  for (const [spread, strength] of [[0.16, 0.05], [0.1, 0.06], [0.05, 0.08]] as const) {
    const light = ctx.createRadialGradient(fire.x, fire.y, 0, fire.x, fire.y, reach);
    light.addColorStop(0, alpha(p.lampFlame, strength * 2.5));
    light.addColorStop(0.35, alpha(p.lampFlame, strength));
    light.addColorStop(1, alpha(p.lampFlame, 0));
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y);
    ctx.arc(fire.x, fire.y, reach, angle - spread, angle + spread);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
