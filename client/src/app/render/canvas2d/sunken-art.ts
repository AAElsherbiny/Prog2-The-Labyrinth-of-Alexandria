import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { cellNoise } from '../scene';

/**
 * Drawing helpers for the Sunken Alexandria, shared by its 2D painter and its
 * 3D textures: sand, algae-covered Greco-Roman stone, walls broken open, coral,
 * fish, a broken column, a treasure chest, the wreck, and the pearl. Every
 * choice comes from cellNoise with a seed: no Math.random().
 * Palette accents: 0 coral orange, 1 coral pink, 2 fish yellow, 3 teal,
 * 4 sea-fan purple, 5 algae, 6 deep algae, 7 gold.
 */

const TAU = Math.PI * 2;
const acc = (p: ThemePalette, i: number) => p.accents[i] ?? p.wallLight;

/** Sea-bed sand with ripples and specks. */
export function drawSand(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number, h: number,
                         sx: number, sy: number): void {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, mix(p.floor, p.floorLight, 0.25 + cellNoise(sx, sy, 1) * 0.2));
  g.addColorStop(1, mix(p.floor, p.floorGap, 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = alpha(p.floorGap, 0.35);
  ctx.lineWidth = Math.max(0.6, h * 0.02);
  for (let r = 0; r < 4; r++) { // ripples
    const ry = y + h * (0.15 + r * 0.24 + cellNoise(sx, sy * 4 + r, 2) * 0.06);
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.bezierCurveTo(x + w * 0.3, ry - h * 0.05, x + w * 0.6, ry + h * 0.05, x + w, ry - h * 0.01);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(p.floorLight, 0.5);
  for (let k = 0; k < 6; k++) {
    ctx.fillRect(x + cellNoise(sx, sy, 10 + k) * w, y + cellNoise(sx, sy, 20 + k) * h, Math.max(1, w * 0.02), Math.max(1, w * 0.02));
  }
}

/** A small scallop shell lying on the sand. */
export function drawShell(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, cy: number, r: number,
                          tint: string): void {
  ctx.fillStyle = mix(p.parchment, tint, 0.35);
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.6);
  ctx.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 1.9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = alpha(p.floorGap, 0.6);
  ctx.lineWidth = Math.max(0.5, r * 0.1);
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.6);
    ctx.lineTo(cx + k * r * 0.35, cy - r * 0.8);
    ctx.stroke();
  }
}

/**
 * Algae hanging from the top edge of a stone face: green curtains with wavy
 * ragged lower edges, a darker and a lighter layer.
 */
function drawAlgaeCurtain(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number, h: number,
                          seed: number): void {
  for (const [colour, reach, strength, salt] of [[acc(p, 6), 0.5, 0.8, 3], [acc(p, 5), 0.3, 0.75, 4]] as const) {
    ctx.fillStyle = alpha(colour, strength);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 16; // alternate long strands and short ones, so the edge is ragged
    for (let k = 0; k <= steps; k++) {
      const fx = x + (k / steps) * w;
      const strand = k % 2 === 0 ? 1 : 0.35;
      const drop = h * reach * strand * (0.3 + cellNoise(seed, k, salt) * 0.7);
      ctx.lineTo(fx, y + drop);
    }
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();
  }
}

/** Barnacles: small pale rings scattered on stone. */
function drawBarnacles(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number, h: number,
                       seed: number): void {
  ctx.strokeStyle = alpha(p.wallLight, 0.7);
  ctx.lineWidth = Math.max(0.5, w * 0.008);
  for (let k = 0; k < 7; k++) {
    const r = Math.max(0.8, w * (0.012 + cellNoise(seed, k, 5) * 0.012));
    ctx.beginPath();
    ctx.arc(x + cellNoise(seed, k, 6) * w, y + h * (0.4 + cellNoise(seed, k, 7) * 0.55), r, 0, TAU);
    ctx.stroke();
  }
}

/** Drowned stone: blocks gone soft at the edges, a crack, algae from above, barnacles. */
export function drawRuinFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                             h: number, seed: number): void {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, mix(p.wallFace, p.wallTop, 0.3));
  g.addColorStop(1, mix(p.wallFace, p.wallMortar, 0.4));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = alpha(p.wallMortar, 0.7);
  ctx.lineWidth = Math.max(1, w * 0.02);
  for (let r = 1; r < 3; r++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (r * h) / 3);
    ctx.lineTo(x + w, y + (r * h) / 3);
    ctx.stroke();
    const jx = x + w * ((0.3 + r * 0.25 + cellNoise(seed, r, 8) * 0.2) % 1);
    ctx.beginPath();
    ctx.moveTo(jx, y + ((r - 1) * h) / 3);
    ctx.lineTo(jx, y + (r * h) / 3);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(0.6, w * 0.01); // a crack
  ctx.beginPath();
  ctx.moveTo(x + w * (0.2 + cellNoise(seed, 0, 9) * 0.5), y + h * 0.35);
  ctx.lineTo(x + w * (0.3 + cellNoise(seed, 1, 9) * 0.4), y + h * 0.6);
  ctx.lineTo(x + w * (0.25 + cellNoise(seed, 2, 9) * 0.5), y + h * 0.9);
  ctx.stroke();
  drawBarnacles(ctx, p, x, y, w, h, seed);
  drawAlgaeCurtain(ctx, p, x, y, w, h, seed);
}

/** The top of a drowned wall: stone with patches of algae and a broken corner. */
export function drawRuinTop(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                            h: number, seed: number): void {
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = alpha(p.wallMortar, 0.55); // a chunk broken off one corner
  const corner = cellNoise(seed, 3, 11) < 0.5;
  ctx.beginPath();
  const cx0 = corner ? x : x + w;
  ctx.moveTo(cx0, y);
  ctx.lineTo(cx0 + (corner ? 1 : -1) * w * (0.2 + cellNoise(seed, 4, 11) * 0.2), y);
  ctx.lineTo(cx0, y + h * (0.3 + cellNoise(seed, 5, 11) * 0.3));
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 4; k++) { // algae patches
    ctx.fillStyle = alpha(k % 2 ? acc(p, 5) : acc(p, 6), 0.75);
    ctx.beginPath();
    ctx.ellipse(x + w * (0.15 + cellNoise(seed, k, 12) * 0.7), y + h * (0.2 + cellNoise(seed, k, 13) * 0.6),
      w * (0.08 + cellNoise(seed, k, 14) * 0.12), h * (0.08 + cellNoise(seed, k, 15) * 0.12),
      cellNoise(seed, k, 16) * Math.PI, 0, TAU);
    ctx.fill();
  }
}

/** A branching coral, drawn upwards from (bx, by). */
function drawBranchCoral(ctx: CanvasRenderingContext2D, colour: string, bx: number, by: number, size: number,
                         seed: number): void {
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  const branch = (x: number, y: number, len: number, angle: number, depth: number) => {
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    ctx.lineWidth = Math.max(0.8, size * 0.06 * (depth + 1) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (depth > 0) {
      const spread = 0.35 + cellNoise(seed, depth, 17) * 0.3;
      branch(x2, y2, len * 0.72, angle - spread, depth - 1);
      branch(x2, y2, len * 0.72, angle + spread, depth - 1);
    }
  };
  branch(bx, by, size * 0.38, -Math.PI / 2, 3);
}

/** A brain coral: a dome with wandering grooves. */
function drawBrainCoral(ctx: CanvasRenderingContext2D, colour: string, cx: number, cy: number, r: number): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.8, 0, Math.PI, 0);
  ctx.lineTo(cx + r, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = alpha('#000000', 0.25);
  ctx.lineWidth = Math.max(0.5, r * 0.08);
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * (1 - k * 0.22), r * 0.8 * (1 - k * 0.22), 0, Math.PI, 0);
    ctx.stroke();
  }
}

/** A stone face grown over with coral: branching coral, brain coral, a sea fan. */
export function drawCoralFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                              h: number, seed: number): void {
  drawRuinFace(ctx, p, x, y, w, h, seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip(); // coral grows within the face
  drawBrainCoral(ctx, acc(p, 2), x + w * 0.72, y + h, Math.min(w * 0.2, h * 0.45));
  drawBranchCoral(ctx, acc(p, 0), x + w * 0.25, y + h, h * 1.1, seed);
  drawBranchCoral(ctx, acc(p, 1), x + w * 0.5, y + h, h * 0.85, seed + 1);
  ctx.strokeStyle = alpha(acc(p, 4), 0.85); // sea fan: a fine lattice fanning out
  ctx.lineWidth = Math.max(0.5, w * 0.008);
  const fx = x + w * 0.88;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(fx, y + h);
    ctx.lineTo(fx + k * w * 0.035, y + h * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Coral growing on top of a wall, as the 3/4 view sees it: two branching
 * corals standing up from the top and a brain coral, in the reef colours.
 * Branches may rise a little above the cell, like a wall's top in this view.
 *
 * @param h height of the wall's top in the 3/4 view
 */
export function drawCoralTop(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                             h: number, seed: number): void {
  const colours = [acc(p, 0), acc(p, 1), acc(p, 4)];
  const pick = (k: number) => colours[Math.floor(cellNoise(seed, k, 30) * colours.length)];
  drawBrainCoral(ctx, acc(p, 2), x + w * (0.2 + cellNoise(seed, 1, 31) * 0.15), y + h * 0.85, w * 0.18);
  for (let k = 0; k < 3; k++) {
    const bx = x + w * (0.4 + k * 0.22 + (cellNoise(seed, k, 32) - 0.5) * 0.1);
    drawBranchCoral(ctx, pick(k), bx, y + h * (0.6 + k * 0.15), w * (0.55 + cellNoise(seed, k, 33) * 0.25), seed + k);
  }
  ctx.fillStyle = alpha(acc(p, 0), 0.9); // a few polyps
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.arc(x + w * (0.12 + cellNoise(seed, k, 34) * 0.76), y + h * (0.25 + cellNoise(seed, k, 35) * 0.3),
      Math.max(1, w * 0.025), 0, TAU);
    ctx.fill();
  }
}

/** A small fish, facing dir (1 right, -1 left); the tail flicks with `flick` (-1..1). */
export function drawFish(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, colour: string,
                         dir: 1 | -1, flick: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.5, size * 0.22, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath(); // tail
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(-size * 0.75, -size * (0.22 + flick * 0.08));
  ctx.lineTo(-size * 0.75, size * (0.22 - flick * 0.08));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#10161a';
  ctx.beginPath();
  ctx.arc(size * 0.28, -size * 0.04, Math.max(0.6, size * 0.05), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/**
 * A wall broken open: a ragged dark hole in the stone with coral round its lip
 * and a sea anemone. The fish that dart in and out are animated by the
 * painter; `fish` paints still ones (for 3D textures).
 */
export function drawHoledFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                              h: number, seed: number, fish: boolean): void {
  drawRuinFace(ctx, p, x, y, w, h, seed);
  const cx = x + w * 0.5;
  const cy = y + h * 0.58;
  const hole = new Path2D();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    const r = 0.75 + cellNoise(seed, k, 18) * 0.35;
    const px = cx + Math.cos(a) * w * 0.27 * r;
    const py = cy + Math.sin(a) * h * 0.32 * r;
    if (k === 0) hole.moveTo(px, py); else hole.lineTo(px, py);
  }
  hole.closePath();
  const depth = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.3);
  depth.addColorStop(0, p.pit);
  depth.addColorStop(1, mix(p.pit, p.wallMortar, 0.6));
  ctx.fillStyle = depth;
  ctx.fill(hole);
  ctx.strokeStyle = alpha(p.wallLight, 0.45);
  ctx.lineWidth = Math.max(1, w * 0.015);
  ctx.stroke(hole);
  drawBranchCoral(ctx, acc(p, 1), cx - w * 0.24, cy + h * 0.38, h * 0.6, seed);
  // anemone: a cluster of short tentacles
  ctx.strokeStyle = acc(p, 0);
  ctx.lineWidth = Math.max(0.8, w * 0.012);
  const ax = cx + w * 0.24;
  const ay = cy + h * 0.3;
  for (let k = -4; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(ax + k * w * 0.012, ay - h * 0.12, ax + k * w * 0.02, ay - h * 0.18);
    ctx.stroke();
  }
  if (fish) {
    drawFish(ctx, cx - w * 0.05, cy - h * 0.05, w * 0.14, acc(p, 2), 1, 0);
    drawFish(ctx, cx + w * 0.08, cy + h * 0.1, w * 0.1, acc(p, 3), -1, 0);
  }
}

/** Sea grass: a few blades bending with the current (`sway`, -1..1). */
export function drawSeagrass(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, baseY: number, h: number,
                             sway: number, seed: number): void {
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const bx = x + (k - 2) * h * 0.08;
    const len = h * (0.6 + cellNoise(seed, k, 19) * 0.4);
    const bend = (sway + cellNoise(seed, k, 20) - 0.5) * h * 0.25;
    ctx.strokeStyle = k % 2 ? acc(p, 5) : acc(p, 6);
    ctx.lineWidth = Math.max(1, h * 0.06);
    ctx.beginPath();
    ctx.moveTo(bx, baseY);
    ctx.quadraticCurveTo(bx + bend * 0.3, baseY - len * 0.5, bx + bend, baseY - len);
    ctx.stroke();
  }
}

/**
 * A broken fluted column standing on its base, its top snapped off, algae on
 * the base and a drum lying beside it. (cx, baseY) is the foot; h the height
 * it would have had whole.
 */
export function drawBrokenColumn(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, baseY: number, h: number,
                                 seed: number): void {
  const stone = mix(p.wallTop, p.wallLight, 0.3);
  const w = h * 0.2;
  const top = baseY - h * (0.62 + cellNoise(seed, 0, 21) * 0.2);
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, mix(stone, p.wallMortar, 0.35));
  g.addColorStop(0.35, mix(stone, p.wallLight, 0.3));
  g.addColorStop(1, mix(stone, p.wallMortar, 0.55));
  ctx.fillStyle = alpha(p.pit, 0.35);
  ctx.beginPath();
  ctx.ellipse(cx + h * 0.05, baseY, h * 0.2, h * 0.05, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.fillRect(cx - w * 0.75, baseY - h * 0.06, w * 1.5, h * 0.06); // base
  ctx.beginPath(); // shaft with a jagged break at the top
  ctx.moveTo(cx - w / 2, baseY - h * 0.06);
  ctx.lineTo(cx - w / 2, top + h * 0.04);
  for (let k = 0; k <= 5; k++) {
    ctx.lineTo(cx - w / 2 + (k / 5) * w, top + cellNoise(seed, k, 22) * h * 0.08);
  }
  ctx.lineTo(cx + w / 2, baseY - h * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = alpha(p.wallMortar, 0.4); // flutes
  ctx.lineWidth = Math.max(0.6, w * 0.04);
  for (let k = 1; k < 5; k++) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + (k / 5) * w, baseY - h * 0.07);
    ctx.lineTo(cx - w / 2 + (k / 5) * w, top + h * 0.08);
    ctx.stroke();
  }
  drawAlgaeCurtain(ctx, p, cx - w / 2, top + h * 0.06, w, h * 0.25, seed);
  // a fallen drum beside it
  const dx = cx + (cellNoise(seed, 1, 21) < 0.5 ? -1 : 1) * h * 0.25;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(dx, baseY - h * 0.06, h * 0.14, h * 0.07, 0.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = alpha(p.wallMortar, 0.5);
  ctx.beginPath();
  ctx.ellipse(dx + h * 0.1, baseY - h * 0.07, h * 0.04, h * 0.065, 0.2, 0, TAU);
  ctx.stroke();
}

/**
 * A treasure chest half sunk in the sand, its lid open, gold spilling out.
 * Drawn standing in the box (x, y, w, h), 3/4 view.
 */
export function drawChest(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                          h: number, seed: number): void {
  const wood = mix(p.wallMortar, acc(p, 0), 0.35);
  const gold = acc(p, 7);
  const bx = x + w * 0.18;
  const bw = w * 0.64;
  const by = y + h * 0.5;
  const bh = h * 0.32;
  ctx.fillStyle = alpha(p.pit, 0.4);
  ctx.beginPath();
  ctx.ellipse(x + w / 2, by + bh, w * 0.42, h * 0.08, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = wood; // the lid, thrown back
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + w * 0.06, by - h * 0.3);
  ctx.lineTo(bx + bw + w * 0.06, by - h * 0.3);
  ctx.lineTo(bx + bw, by);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(gold, p.exitLight, 0.3); // gold inside
  ctx.fillRect(bx + w * 0.02, by - h * 0.04, bw - w * 0.04, h * 0.08);
  ctx.fillStyle = wood; // the box
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = gold; // iron-and-brass straps
  ctx.lineWidth = Math.max(1, w * 0.025);
  for (const f of [0.18, 0.82]) {
    ctx.beginPath();
    ctx.moveTo(bx + bw * f, by);
    ctx.lineTo(bx + bw * f, by + bh);
    ctx.stroke();
  }
  ctx.fillStyle = gold; // the lock, and coins spilled on the sand
  ctx.fillRect(bx + bw * 0.45, by + bh * 0.2, bw * 0.1, bh * 0.25);
  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    ctx.ellipse(x + w * (0.15 + cellNoise(seed, k, 23) * 0.7), by + bh + h * (0.02 + cellNoise(seed, k, 24) * 0.1),
      w * 0.035, w * 0.02, 0, 0, TAU);
    ctx.fill();
  }
  drawAlgaeCurtain(ctx, p, bx, by + bh * 0.05, bw, bh * 0.5, seed);
}

/**
 * The wreck, seen from above at a slant, lying across a box two cells long:
 * a listing hull with planks, holes where planks are gone, a snapped mast
 * lying across the deck. Horizontal; the painter rotates it for a vertical pair.
 */
export function drawShipwreck(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                              h: number, seed: number): void {
  const wood = mix(p.wallMortar, acc(p, 0), 0.3);
  const plank = mix(wood, p.wallLight, 0.15);
  const cy = y + h * 0.55;
  ctx.save();
  ctx.translate(x + w / 2, cy);
  ctx.rotate(-0.08);
  const hull = new Path2D(); // pointed bow at the right, square stern at the left
  hull.moveTo(-w * 0.46, -h * 0.28);
  hull.lineTo(w * 0.3, -h * 0.3);
  hull.quadraticCurveTo(w * 0.5, -h * 0.05, w * 0.48, h * 0.02);
  hull.quadraticCurveTo(w * 0.4, h * 0.28, w * 0.28, h * 0.3);
  hull.lineTo(-w * 0.46, h * 0.26);
  hull.closePath();
  ctx.fillStyle = alpha(p.pit, 0.45); // shadow on the sand
  ctx.translate(w * 0.02, h * 0.08);
  ctx.fill(hull);
  ctx.translate(-w * 0.02, -h * 0.08);
  ctx.fillStyle = wood;
  ctx.fill(hull);
  ctx.save();
  ctx.clip(hull);
  ctx.strokeStyle = alpha(p.wallMortar, 0.8); // deck planks
  ctx.lineWidth = Math.max(1, h * 0.02);
  for (let k = -5; k <= 5; k++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, k * h * 0.06);
    ctx.lineTo(w * 0.5, k * h * 0.06);
    ctx.stroke();
  }
  ctx.fillStyle = plank;
  ctx.fillRect(-w * 0.5, -h * 0.3, w, h * 0.05); // the high (listing) rail, catching light
  for (let k = 0; k < 3; k++) { // holes where planks are gone
    ctx.fillStyle = p.pit;
    ctx.beginPath();
    ctx.ellipse(-w * 0.3 + k * w * 0.25 + cellNoise(seed, k, 25) * w * 0.05, (cellNoise(seed, k, 26) - 0.5) * h * 0.3,
      w * (0.04 + cellNoise(seed, k, 27) * 0.04), h * 0.07, 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = alpha(p.wallMortar, 0.9);
  ctx.lineWidth = Math.max(1, h * 0.025);
  ctx.stroke(hull);
  // Railing: a rail along both sides on short posts, broken off in places.
  ctx.strokeStyle = plank;
  ctx.lineWidth = Math.max(1, h * 0.022);
  for (const side of [-1, 1]) {
    const ry = side * h * 0.25;
    for (let k = 0; k < 9; k++) {
      const rx = -w * 0.42 + k * w * 0.085;
      if (cellNoise(seed, k + side * 10, 28) < 0.25) continue; // a gap where the rail is gone
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + w * 0.085, ry - side * h * 0.005);
      ctx.stroke();
      ctx.fillStyle = plank;
      ctx.fillRect(rx - h * 0.015, ry - h * 0.015, h * 0.03, h * 0.03); // the post, seen from above
    }
  }
  ctx.strokeStyle = wood; // the bowsprit
  ctx.lineWidth = Math.max(1.5, h * 0.035);
  ctx.beginPath();
  ctx.moveTo(w * 0.42, -h * 0.02);
  ctx.lineTo(w * 0.58, -h * 0.1);
  ctx.stroke();
  ctx.fillStyle = mix(wood, p.wallMortar, 0.4); // the mast stump and the snapped mast lying across
  ctx.beginPath();
  ctx.arc(-w * 0.05, 0, h * 0.06, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.rotate(0.5);
  drawTornSail(ctx, p, w * 0.05, h * 0.03, w * 0.3, h * 0.45, seed); // still bent to the fallen mast
  ctx.fillStyle = plank;
  ctx.fillRect(-w * 0.02, -h * 0.03, w * 0.42, h * 0.06);
  ctx.restore();
  drawTornSail(ctx, p, -w * 0.4, -h * 0.2, w * 0.2, h * 0.3, seed + 7); // a scrap caught on the stern
  drawAlgaeCurtain(ctx, p, -w * 0.46, -h * 0.28, w * 0.7, h * 0.18, seed);
  ctx.restore();
}

/**
 * A torn sail of old white canvas hanging from its top edge at (x, y): seams,
 * a ragged bottom edge and a few holes, faded and stained by the sea.
 */
export function drawTornSail(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                             h: number, seed: number): void {
  const cloth = mix(p.parchment, '#ffffff', 0.35);
  const sail = new Path2D();
  sail.moveTo(x, y);
  sail.lineTo(x + w, y);
  const teeth = 6;
  for (let k = teeth; k >= 0; k--) { // ragged bottom edge, right to left
    const tx = x + (w * k) / teeth;
    sail.lineTo(tx, y + h * (0.55 + cellNoise(seed, k, 36) * 0.45));
  }
  sail.closePath();
  for (let k = 0; k < 3; k++) { // rips: holes cut with the even-odd rule, so what is under the sail shows
    const hx = x + w * (0.2 + cellNoise(seed, k, 37) * 0.6);
    const hy = y + h * (0.25 + cellNoise(seed, k, 38) * 0.35);
    const rx = w * (0.03 + cellNoise(seed, k, 39) * 0.03);
    sail.moveTo(hx + rx, hy); // start each hole as its own closed shape
    sail.ellipse(hx, hy, rx, h * 0.06, 0, 0, TAU);
  }
  ctx.save();
  ctx.fillStyle = alpha(cloth, 0.88);
  ctx.fill(sail, 'evenodd');
  ctx.clip(sail, 'evenodd');
  ctx.strokeStyle = alpha(p.wallMortar, 0.25); // seams
  ctx.lineWidth = Math.max(0.6, w * 0.012);
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * k) / 4, y);
    ctx.lineTo(x + (w * k) / 4, y + h);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(acc(p, 6), 0.35); // green stain from the bottom up
  ctx.fillRect(x, y + h * 0.6, w, h * 0.4);
  ctx.restore();
}

/** A deep trench in the sea bed (the well): ragged rock lips and darkness. */
export function drawTrench(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                           h: number, seed: number): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const crack = new Path2D();
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * TAU;
    const r = 0.8 + cellNoise(seed, k, 28) * 0.35;
    const px = cx + Math.cos(a) * w * 0.38 * r;
    const py = cy + Math.sin(a) * h * 0.2 * r;
    if (k === 0) crack.moveTo(px, py); else crack.lineTo(px, py);
  }
  crack.closePath();
  ctx.fillStyle = p.wellRim;
  ctx.save();
  ctx.translate(0, -h * 0.03);
  ctx.fill(crack);
  ctx.restore();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.4);
  g.addColorStop(0, p.pit);
  g.addColorStop(0.7, p.pit);
  g.addColorStop(1, mix(p.pit, p.wellRim, 0.5));
  ctx.fillStyle = g;
  ctx.fill(crack);
}

/** A pearl resting in an open clam shell, softly glowing. */
export function drawPearl(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, cy: number, r: number): void {
  const shell = mix(acc(p, 1), p.parchment, 0.55);
  for (const [dy, flip] of [[r * 0.15, 1], [-r * 0.55, -1]] as const) { // lower and upper valves
    ctx.fillStyle = flip > 0 ? shell : mix(shell, p.wallMortar, 0.15);
    ctx.beginPath();
    ctx.ellipse(cx, cy + dy, r * 1.6, r * 0.75, 0, flip > 0 ? 0 : Math.PI, flip > 0 ? Math.PI : TAU);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(p.wallMortar, 0.35);
    ctx.lineWidth = Math.max(0.5, r * 0.08);
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy);
      ctx.lineTo(cx + k * r * 0.45, cy + dy + flip * r * 0.7);
      ctx.stroke();
    }
  }
  const pearl = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  pearl.addColorStop(0, p.gemLight);
  pearl.addColorStop(0.55, p.gem);
  pearl.addColorStop(1, p.gemDark);
  ctx.fillStyle = pearl;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = alpha(acc(p, 1), 0.18); // a faint pink sheen
  ctx.beginPath();
  ctx.arc(cx + r * 0.2, cy + r * 0.25, r * 0.6, 0, TAU);
  ctx.fill();
}

/**
 * A rope ladder let down from the surface: two ropes and wooden rungs, from
 * above the cell (it comes from out of sight) down to the sand.
 *
 * @param cx the ladder's centre line, in pixels
 * @param top where it starts (may be above the cell)
 * @param bottom where its foot rests
 * @param w its width
 */
export function drawRopeLadder(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, top: number,
                               bottom: number, w: number): void {
  const rope = p.entrance;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha('#3a2a18', 0.9);
  ctx.lineWidth = Math.max(1.5, w * 0.14);
  for (let y = top + w * 0.35; y < bottom; y += w * 0.5) { // rungs
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y);
    ctx.lineTo(cx + w / 2, y);
    ctx.stroke();
  }
  ctx.strokeStyle = rope;
  ctx.lineWidth = Math.max(1, w * 0.08);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * w / 2, top);
    ctx.quadraticCurveTo(cx + side * w * 0.55, (top + bottom) / 2, cx + side * w / 2, bottom);
    ctx.stroke();
  }
}
