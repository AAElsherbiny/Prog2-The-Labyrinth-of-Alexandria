import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { cellNoise } from '../scene';
import { Painting } from './tile-painter';

/**
 * Drawing helpers for the Lost Library, shared by its 2D painter and its 3D
 * textures, so shelves, scroll racks, panels and paintings look the same in
 * both views. Every choice comes from cellNoise with a seed: no Math.random().
 * Each helper draws into the box (x, y, w, h).
 */

/** A row of book spines standing on a plank. */
export function drawBooks(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number, h: number,
                          seed: number): void {
  ctx.fillStyle = p.wallMortar;
  ctx.fillRect(x, y, w, h);
  const plank = Math.max(2, h * 0.12);
  let bx = x + w * 0.03;
  let k = 0;
  while (bx < x + w * 0.97) {
    const n = cellNoise(seed, k, 1);
    const bw = w * (0.055 + cellNoise(seed, k, 2) * 0.06);
    if (n < 0.07) { // a gap on the shelf
      bx += bw;
      k++;
      continue;
    }
    const bh = (h - plank) * (0.6 + cellNoise(seed, k, 3) * 0.33);
    const width = Math.min(bw, x + w * 0.97 - bx);
    const colour = p.accents[Math.floor(cellNoise(seed, k, 4) * p.accents.length)] ?? p.wallFace;
    const shade = mix(colour, p.wallMortar, cellNoise(seed, k, 5) * 0.45);
    ctx.fillStyle = shade;
    ctx.fillRect(bx, y + h - plank - bh, width - Math.max(1, w * 0.006), bh);
    // gilt bands across the spine
    ctx.fillStyle = alpha(p.wallLight, 0.55);
    const band = Math.max(1, h * 0.025);
    ctx.fillRect(bx, y + h - plank - bh * 0.85, width - 1, band);
    ctx.fillRect(bx, y + h - plank - bh * 0.2, width - 1, band);
    bx += bw;
    k++;
  }
  // the plank, and the shadow of the shelf above
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y + h - plank, w, plank);
  ctx.fillStyle = alpha(p.wallLight, 0.35);
  ctx.fillRect(x, y + h - plank, w, Math.max(1, plank * 0.25));
  const shadow = ctx.createLinearGradient(0, y, 0, y + h * 0.35);
  shadow.addColorStop(0, alpha(p.pit, 0.6));
  shadow.addColorStop(1, alpha(p.pit, 0));
  ctx.fillStyle = shadow;
  ctx.fillRect(x, y, w, h * 0.35);
}

/** A bookcase front: an outer frame and `rows` rows of books. */
export function drawBookcase(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                             h: number, rows: number, seed: number): void {
  const post = w * 0.05;
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y, w, h);
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    drawBooks(ctx, p, x + post, y + r * rowH, w - 2 * post, rowH, seed * 7 + r);
  }
  ctx.fillStyle = alpha(p.wallLight, 0.25);
  ctx.fillRect(x, y, Math.max(1, post * 0.3), h);
}

/** Pigeonholes holding rolled papyrus scrolls, seen end-on. */
export function drawScrollRack(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number, cols: number, rows: number, seed: number): void {
  ctx.fillStyle = p.wallTop;
  ctx.fillRect(x, y, w, h);
  const cw = w / cols;
  const ch = h / rows;
  const frame = Math.max(1.5, Math.min(cw, ch) * 0.1);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hx = x + c * cw + frame;
      const hy = y + r * ch + frame;
      const hw = cw - 2 * frame;
      const hh = ch - 2 * frame;
      ctx.fillStyle = p.wallMortar;
      ctx.fillRect(hx, hy, hw, hh);
      const count = Math.floor(cellNoise(seed, r * cols + c, 9) * 4); // 0 to 3 scrolls
      const rad = Math.min(hw, hh) * 0.24;
      for (let s = 0; s < count; s++) {
        const sx = hx + hw * (0.28 + (s % 2) * 0.44);
        const sy = hy + hh * (s < 2 ? 0.66 : 0.32);
        ctx.fillStyle = p.parchment;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mix(p.parchment, p.wallMortar, 0.5);
        ctx.lineWidth = Math.max(0.6, rad * 0.25);
        ctx.beginPath();
        ctx.arc(sx, sy, rad * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

/** Wooden wall panelling: two raised panels with lit and shaded edges. */
export function drawPanelling(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                              h: number): void {
  ctx.fillStyle = mix(p.wallFace, p.wallTop, 0.5);
  ctx.fillRect(x, y, w, h);
  const m = Math.min(w, h) * 0.08;
  for (let i = 0; i < 2; i++) {
    const px = x + m + i * (w / 2);
    const pw = w / 2 - 1.5 * m;
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(px, y + m, pw, h - 2 * m);
    ctx.fillStyle = alpha(p.wallLight, 0.4);
    ctx.fillRect(px, y + m, pw, Math.max(1, m * 0.25));
    ctx.fillRect(px, y + m, Math.max(1, m * 0.25), h - 2 * m);
    ctx.fillStyle = alpha(p.pit, 0.5);
    ctx.fillRect(px, y + h - m - Math.max(1, m * 0.25), pw, Math.max(1, m * 0.25));
  }
}

/**
 * A framed piece from the scholars' collection: a world map, a brass astrolabe,
 * a temple elevation, or a chart of the zodiac. All but the astrolabe are inked
 * on aged parchment, darkened at the edges.
 */
export function drawPainting(ctx: CanvasRenderingContext2D, p: ThemePalette, kind: Painting,
                             x: number, y: number, w: number, h: number): void {
  const f = Math.min(w, h) * 0.1;
  // gilt frame
  const gilt = ctx.createLinearGradient(x, y, x + w, y + h);
  gilt.addColorStop(0, mix(p.wallLight, p.exitLight, 0.5));
  gilt.addColorStop(0.5, p.wallTop);
  gilt.addColorStop(1, p.wallLight);
  ctx.fillStyle = gilt;
  ctx.fillRect(x, y, w, h);
  const ix = x + f;
  const iy = y + f;
  const iw = w - 2 * f;
  const ih = h - 2 * f;
  const ink = mix(p.wallMortar, p.wallTop, 0.3);
  const line = (k: number) => Math.max(0.5, iw * k);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  if (kind === 'astrolabe') {
    // A brass astrolabe on dark cloth: rim with degree ticks, inner plate with
    // curved altitude lines, the star-pointed rete, and the sighting bar.
    ctx.fillStyle = mix(p.accents[3] ?? p.wallFace, p.pit, 0.55);
    ctx.fillRect(ix, iy, iw, ih);
    const cx = ix + iw / 2;
    const cy = iy + ih / 2;
    const r = Math.min(iw, ih) * 0.42;
    const brass = mix(p.wallLight, p.exitLight, 0.35);
    ctx.fillStyle = mix(brass, p.wallTop, 0.35);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = brass;
    ctx.lineWidth = line(0.02);
    for (const k of [1, 0.82]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineWidth = line(0.008);
    for (let d = 0; d < 72; d++) {
      const a = (d / 72) * Math.PI * 2;
      const inner = d % 6 === 0 ? 0.82 : 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * inner, cy + Math.sin(a) * r * inner);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.strokeStyle = alpha(p.wallMortar, 0.7); // altitude circles of the plate, crowding towards the top
    for (let k = 1; k <= 4; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy - r * (0.08 * k), r * (0.7 - k * 0.13), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = brass; // the rete: an open ring with pointed star tips
    ctx.lineWidth = line(0.014);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.12, r * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.3, cy + r * 0.12 + Math.sin(a) * r * 0.3);
      ctx.lineTo(cx + Math.cos(a) * r * 0.72, cy + r * 0.12 + Math.sin(a) * r * 0.72);
      ctx.stroke();
    }
    ctx.lineWidth = line(0.03); // alidade
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.95, cy + r * 0.3);
    ctx.lineTo(cx + r * 0.95, cy - r * 0.3);
    ctx.stroke();
    ctx.fillStyle = brass; // the ring it hangs from
    ctx.beginPath();
    ctx.arc(cx, cy - r * 1.02, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Aged parchment, darker at the edges.
    ctx.fillStyle = p.parchment;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    if (kind === 'world-map') {
      // A Ptolemaic world map: curved meridians and parallels, the known lands in sepia.
      ctx.lineWidth = line(0.008);
      ctx.strokeStyle = alpha(ink, 0.5);
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        ctx.ellipse(ix + iw / 2, iy + ih * 1.25, iw * (0.12 + Math.abs(k) * 0.14), ih * 1.05, 0, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.ellipse(ix + iw / 2, iy + ih * 1.25, iw * 0.62, ih * (0.42 + k * 0.17), 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }
      const lands: [number, number, number, number][] = [[0.3, 0.35, 0.16, 0.12], [0.38, 0.66, 0.14, 0.2], [0.68, 0.42, 0.24, 0.16]];
      lands.forEach(([lx, ly, rx, ry], li) => {
        ctx.beginPath();
        for (let k = 0; k <= 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          const wob = 0.75 + cellNoise(li, k % 14, 140) * 0.45;
          const px = ix + iw * (lx + Math.cos(a) * rx * wob);
          const py = iy + ih * (ly + Math.sin(a) * ry * wob);
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = mix(p.parchment, p.wallTop, 0.3);
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = line(0.012);
        ctx.stroke();
      });
      // a small wind rose in the corner
      const wx = ix + iw * 0.85;
      const wy = iy + ih * 0.8;
      const wr = Math.min(iw, ih) * 0.1;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const rr = k % 2 === 0 ? wr : wr * 0.4;
        if (k === 0) ctx.moveTo(wx + Math.cos(a) * rr, wy + Math.sin(a) * rr);
        else ctx.lineTo(wx + Math.cos(a) * rr, wy + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = alpha(ink, 0.7);
      ctx.fill();
    } else if (kind === 'temple-plan') {
      // An architect's elevation of a temple front: steps, six columns,
      // entablature and pediment, with dimension lines and a proportion circle.
      ctx.lineWidth = line(0.011);
      const left = ix + iw * 0.14;
      const right = ix + iw * 0.86;
      const base = iy + ih * 0.82;
      for (let s = 0; s < 3; s++) {
        ctx.strokeRect(left - s * iw * 0.025, base + s * ih * 0.035, right - left + s * iw * 0.05, ih * 0.035);
      }
      const colTop = iy + ih * 0.42;
      for (let c = 0; c < 6; c++) {
        const cx = left + (right - left) * (0.07 + c * 0.172);
        ctx.strokeRect(cx - iw * 0.022, colTop, iw * 0.044, base - colTop);
        ctx.strokeRect(cx - iw * 0.032, colTop - ih * 0.025, iw * 0.064, ih * 0.025); // capital
      }
      ctx.strokeRect(left, colTop - ih * 0.09, right - left, ih * 0.065); // entablature
      ctx.beginPath(); // pediment
      ctx.moveTo(left - iw * 0.02, colTop - ih * 0.09);
      ctx.lineTo(ix + iw / 2, iy + ih * 0.13);
      ctx.lineTo(right + iw * 0.02, colTop - ih * 0.09);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = alpha(ink, 0.45); // the proportion circle and its square
      ctx.lineWidth = line(0.006);
      ctx.beginPath();
      ctx.arc(ix + iw / 2, iy + ih * 0.52, ih * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(ix + iw / 2 - ih * 0.3, iy + ih * 0.22, ih * 0.6, ih * 0.6);
      ctx.strokeStyle = ink; // a dimension line with end ticks
      const dy = iy + ih * 0.95;
      ctx.beginPath();
      ctx.moveTo(left, dy);
      ctx.lineTo(right, dy);
      ctx.moveTo(left, dy - ih * 0.025);
      ctx.lineTo(left, dy + ih * 0.025);
      ctx.moveTo(right, dy - ih * 0.025);
      ctx.lineTo(right, dy + ih * 0.025);
      ctx.stroke();
    } else {
      // A chart of the heavens: the zodiac ring in twelve houses, each with a
      // little sign, and constellations inside.
      const cx = ix + iw / 2;
      const cy = iy + ih / 2;
      const r = Math.min(iw, ih) * 0.44;
      ctx.lineWidth = line(0.01);
      for (const k of [1, 0.78, 0.3]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
        // a sign: two tiny strokes and a dot, different in each house
        const m = a + Math.PI / 12;
        const sx = cx + Math.cos(m) * r * 0.89;
        const sy = cy + Math.sin(m) * r * 0.89;
        const sz = r * 0.06;
        ctx.beginPath();
        ctx.arc(sx, sy, sz * (0.5 + cellNoise(k, 0, 150) * 0.5), 0, Math.PI * (1 + cellNoise(k, 1, 150)));
        ctx.moveTo(sx - sz, sy + sz * (cellNoise(k, 2, 150) - 0.5));
        ctx.lineTo(sx + sz, sy - sz * (cellNoise(k, 3, 150) - 0.5));
        ctx.stroke();
      }
      const stars: [number, number][] = [];
      for (let k = 0; k < 10; k++) {
        const a = cellNoise(k, 4, 150) * Math.PI * 2;
        const d = r * (0.32 + cellNoise(k, 5, 150) * 0.42);
        stars.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
      }
      ctx.strokeStyle = alpha(ink, 0.55);
      ctx.beginPath();
      stars.slice(0, 5).forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
      stars.slice(5, 9).forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
      ctx.stroke();
      ctx.fillStyle = ink;
      for (const [sx, sy] of stars) {
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.7, r * 0.035), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); // the sun at the centre
      ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    // age: darker towards the edges
    const age = ctx.createRadialGradient(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) * 0.25, ix + iw / 2, iy + ih / 2, Math.max(iw, ih) * 0.75);
    age.addColorStop(0, alpha(p.wallTop, 0));
    age.addColorStop(1, alpha(p.wallTop, 0.55));
    ctx.fillStyle = age;
    ctx.fillRect(ix, iy, iw, ih);
  }
  ctx.restore();
}

/** A wooden library ladder leaning on the shelves. */
export function drawLadder(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                           h: number): void {
  const wood = mix(p.wallLight, p.wallTop, 0.35);
  ctx.strokeStyle = wood;
  ctx.lineWidth = Math.max(1.5, w * 0.045);
  ctx.lineCap = 'round';
  const l1 = x + w * 0.3;
  const l2 = x + w * 0.62;
  ctx.beginPath();
  ctx.moveTo(l1 + w * 0.08, y + h * 0.05);
  ctx.lineTo(l1, y + h * 0.98);
  ctx.moveTo(l2 + w * 0.08, y + h * 0.05);
  ctx.lineTo(l2, y + h * 0.98);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, w * 0.03);
  for (let r = 1; r <= 5; r++) {
    const fy = y + h * (0.05 + r * 0.155);
    const off = w * 0.08 * (1 - r / 6.2);
    ctx.beginPath();
    ctx.moveTo(l1 + off, fy);
    ctx.lineTo(l2 + off, fy);
    ctx.stroke();
  }
}

/** Floor boards: `rows` planks across the box, joints staggered, grain and nails. */
export function drawPlanks(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                           h: number, rows: number, sx: number, sy: number): void {
  ctx.fillStyle = p.floorGap;
  ctx.fillRect(x, y, w, h);
  const rh = h / rows;
  const gap = Math.max(1, h * 0.012);
  for (let r = 0; r < rows; r++) {
    const ry = y + r * rh;
    const joint = x + w * (0.2 + cellNoise(sx, sy * rows + r, 31) * 0.6);
    for (const [a, b, salt] of [[x, joint, 32], [joint, x + w, 33]] as const) {
      ctx.fillStyle = mix(p.floor, cellNoise(sx, sy * rows + r, salt) > 0.5 ? p.floorLight : p.floorGap,
        cellNoise(sx * 3 + salt, sy * rows + r, 34) * 0.4);
      ctx.fillRect(a + gap / 2, ry + gap / 2, b - a - gap, rh - gap);
      ctx.strokeStyle = alpha(p.floorGap, 0.35); // grain
      ctx.lineWidth = Math.max(0.5, rh * 0.03);
      ctx.beginPath();
      const gy = ry + rh * (0.3 + cellNoise(sx, sy * rows + r, salt + 5) * 0.4);
      ctx.moveTo(a + 2, gy);
      ctx.bezierCurveTo(a + (b - a) * 0.3, gy - rh * 0.12, a + (b - a) * 0.7, gy + rh * 0.12, b - 2, gy);
      ctx.stroke();
      ctx.fillStyle = alpha(p.pit, 0.6); // nails
      const nail = Math.max(0.8, rh * 0.05);
      ctx.fillRect(a + (b - a) * 0.08, ry + rh * 0.45, nail, nail);
      ctx.fillRect(b - (b - a) * 0.08 - nail, ry + rh * 0.45, nail, nail);
    }
  }
}

/** A rolled scroll lying at an angle, seen from above. */
export function drawScroll(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, cy: number, len: number,
                           angle: number): void {
  const r = len * 0.16;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = alpha(p.pit, 0.35);
  ctx.fillRect(-len / 2, -r + r * 0.6, len, r * 2);
  const body = ctx.createLinearGradient(0, -r, 0, r);
  body.addColorStop(0, p.parchment);
  body.addColorStop(1, mix(p.parchment, p.wallTop, 0.45));
  ctx.fillStyle = body;
  ctx.fillRect(-len / 2, -r, len, r * 2);
  ctx.fillStyle = p.wallTop; // the wooden rod ends
  ctx.fillRect(-len / 2 - r * 0.5, -r * 0.5, r * 0.5, r);
  ctx.fillRect(len / 2, -r * 0.5, r * 0.5, r);
  ctx.restore();
}

/** Which sides of a carpeted cell end the carpet (a border is woven there). */
export interface CarpetEdges {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

/**
 * One cell of an old red carpet: a field of faded diamonds, a woven border
 * on the sides where the carpet ends, worn pale patches, and (by `holes`)
 * ragged holes torn through it, so whatever is under it shows: in 2D the
 * planks drawn just before, in 3D the transparent texture shows the floor.
 * The holes' edges are frayed with loose threads.
 *
 * @param x the cell's left edge, in pixels
 * @param y the cell's top edge, in pixels
 * @param t the cell's size, in pixels
 * @param edges the sides where the carpet ends
 * @param holes how ripped this cell is: 0 none, 1 one hole, 2 two holes, 3 a torn corner
 * @param seed picks the holes' shapes and the worn patches
 */
export function drawCarpet(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, t: number,
                           edges: CarpetEdges, holes: number, seed: number): void {
  const red = mix(p.accents[0] ?? '#7a2e24', '#4a0f0f', 0.35);
  const dark = mix(red, p.pit, 0.45);
  const gold = mix(p.accents[2] ?? '#8a6f2a', p.floorLight, 0.3);
  const tears: [number, number][][] = [];
  const tear = (cx: number, cy: number, r: number, k: number) => {
    const pts: [number, number][] = [];
    for (let a = 0; a < 9; a++) {
      const rr = r * (0.55 + cellNoise(seed, k * 10 + a, 83) * 0.7);
      const ang = (a / 9) * Math.PI * 2;
      pts.push([x + (cx + Math.cos(ang) * rr) * t, y + (cy + Math.sin(ang) * rr * 0.8) * t]);
    }
    tears.push(pts);
  };
  const at = (k: number, salt: number) => 0.25 + cellNoise(seed, k, salt) * 0.5;
  if (holes === 1 || holes === 2) tear(at(0, 84), at(0, 85), 0.16 + cellNoise(seed, 0, 86) * 0.1, 0);
  if (holes === 2) tear(at(1, 84), at(1, 85), 0.1, 1);
  if (holes === 3) tear(cellNoise(seed, 2, 84) < 0.5 ? 0.05 : 0.95, cellNoise(seed, 2, 85) < 0.5 ? 0.05 : 0.95, 0.38, 2);

  const shape = new Path2D();
  shape.rect(x, y, t, t);
  for (const pts of tears) {
    shape.moveTo(pts[0][0], pts[0][1]);
    for (const [px, py] of pts.slice(1)) shape.lineTo(px, py);
    shape.closePath();
  }
  ctx.save();
  ctx.clip(shape, 'evenodd');
  ctx.fillStyle = red;
  ctx.fillRect(x, y, t, t);
  // The field: one faded diamond per cell, so the pattern runs on across cells.
  ctx.strokeStyle = alpha(gold, 0.35);
  ctx.lineWidth = Math.max(1, t * 0.025);
  ctx.beginPath();
  ctx.moveTo(x + t / 2, y + t * 0.18);
  ctx.lineTo(x + t * 0.82, y + t / 2);
  ctx.lineTo(x + t / 2, y + t * 0.82);
  ctx.lineTo(x + t * 0.18, y + t / 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = alpha(dark, 0.6);
  ctx.beginPath();
  ctx.arc(x + t / 2, y + t / 2, t * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // The border, woven where the carpet ends: dark band between two gold lines.
  const b = t * 0.16;
  const band = (bx: number, by: number, bw: number, bh: number) => {
    ctx.fillStyle = dark;
    ctx.fillRect(bx, by, bw, bh);
  };
  if (edges.n) band(x, y, t, b);
  if (edges.s) band(x, y + t - b, t, b);
  if (edges.w) band(x, y, b, t);
  if (edges.e) band(x + t - b, y, b, t);
  ctx.strokeStyle = alpha(gold, 0.7);
  ctx.lineWidth = Math.max(1, t * 0.02);
  ctx.beginPath();
  const inner = b * 1.05;
  if (edges.n) { ctx.moveTo(edges.w ? x + inner : x, y + inner); ctx.lineTo(edges.e ? x + t - inner : x + t, y + inner); }
  if (edges.s) { ctx.moveTo(edges.w ? x + inner : x, y + t - inner); ctx.lineTo(edges.e ? x + t - inner : x + t, y + t - inner); }
  if (edges.w) { ctx.moveTo(x + inner, edges.n ? y + inner : y); ctx.lineTo(x + inner, edges.s ? y + t - inner : y + t); }
  if (edges.e) { ctx.moveTo(x + t - inner, edges.n ? y + inner : y); ctx.lineTo(x + t - inner, edges.s ? y + t - inner : y + t); }
  ctx.stroke();
  // Worn patches where the pile has gone, showing the paler weave.
  for (let k = 0; k < 2; k++) {
    if (cellNoise(seed, k, 87) < 0.5) continue;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, t * 0.3);
    g.addColorStop(0, alpha(p.floorLight, 0.3));
    g.addColorStop(1, alpha(p.floorLight, 0));
    ctx.save();
    ctx.translate(x + at(k + 3, 84) * t, y + at(k + 3, 85) * t);
    ctx.fillStyle = g;
    ctx.fillRect(-t * 0.3, -t * 0.3, t * 0.6, t * 0.6);
    ctx.restore();
  }
  ctx.restore();
  // Frayed threads round each tear, and its torn edge a little darker.
  for (const pts of tears) {
    ctx.strokeStyle = alpha(p.pit, 0.5);
    ctx.lineWidth = Math.max(1, t * 0.02);
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = alpha(mix(red, p.floorLight, 0.4), 0.9);
    ctx.lineWidth = Math.max(0.8, t * 0.012);
    const cx = pts.reduce((sum, q) => sum + q[0], 0) / pts.length;
    const cy = pts.reduce((sum, q) => sum + q[1], 0) / pts.length;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const len = 0.15 + cellNoise(seed, i, 88) * 0.25; // a thread hanging into the hole
      ctx.moveTo(px, py);
      ctx.lineTo(px + (cx - px) * len, py + (cy - py) * len);
    });
    ctx.stroke();
  }
}
