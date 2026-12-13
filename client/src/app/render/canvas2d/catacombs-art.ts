import { ThemePalette } from '../../theme/theme';
import { alpha, mix } from '../color';
import { cellNoise } from '../scene';

/**
 * Drawing helpers for the Forgotten Catacombs, shared by the 2D painter and the
 * 3D textures, after the real reliefs and paintings of Kom El-Shoqafa: the Apis
 * bull on its altar between winged Isis and a priest, offerings before Osiris,
 * the painted burial niche with a mummy on a lion bed, statues and papyrus columns.
 *
 * Carvings are raised relief: each figure is drawn three times, a dark shadow
 * offset down-right, a pale highlight offset up-left, then the stone surface on
 * top, so it stands out of the wall. Fine details are then cut in as grooves.
 *
 * Figures are drawn in "unit" coordinates: (0, 0) is between the feet, y = -1
 * the top of the head; x grows the way the figure faces. Every choice of
 * variety comes from cellNoise, never Math.random().
 */

/** Something drawn in unit coordinates with the current fill and stroke colour. */
type Shape = (ctx: CanvasRenderingContext2D) => void;

const TAU = Math.PI * 2;

/** Stone tones for raised relief. */
function tones(p: ThemePalette) {
  return {
    base: mix(p.wallTop, p.wallLight, 0.2),
    shadow: alpha(p.wallMortar, 0.8),
    light: alpha(p.wallLight, 0.6),
    groove: alpha(p.wallMortar, 0.6),
  };
}

/**
 * Draws a shape in raised relief.
 *
 * @param x where the unit origin goes, in pixels
 * @param y where the unit origin goes, in pixels
 * @param h how many pixels one unit is (the figure's height)
 * @param dir 1 faces right, -1 faces left
 * @param body the silhouette
 * @param details grooves cut into it afterwards (optional)
 */
function relief(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, h: number, dir: 1 | -1,
                body: Shape, details?: Shape): void {
  const t = tones(p);
  const d = Math.max(0.8, h * 0.012);
  for (const [dx, dy, colour] of [[d, d, t.shadow], [-d * 0.7, -d * 0.7, t.light], [0, 0, t.base]] as const) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.scale(dir * h, h);
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    body(ctx);
    ctx.restore();
  }
  if (details) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * h, h);
    ctx.strokeStyle = t.groove;
    ctx.fillStyle = t.groove;
    ctx.lineWidth = 0.007;
    ctx.lineCap = 'round';
    details(ctx);
    ctx.restore();
  }
}

function poly(ctx: CanvasRenderingContext2D, pts: number[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function line(ctx: CanvasRenderingContext2D, width: number, pts: number[]): void {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

/** Headdresses for the standing figures. */
export type Crown = 'nemes' | 'double' | 'anubis';

/**
 * A man in profile, striding, in a pleated kilt: a priest or a pharaoh.
 *
 * @param crown nemes head-cloth, the double crown, or the jackal head of Anubis
 * @param offering arms raised, holding a harp-shaped offering; otherwise arms down
 */
function man(crown: Crown, offering: boolean): { body: Shape; details: Shape } {
  const body: Shape = (ctx) => {
    poly(ctx, [-0.075, -0.755, 0.085, -0.755, 0.05, -0.535, -0.045, -0.535]); // torso
    poly(ctx, [-0.055, -0.54, 0.06, -0.54, 0.13, -0.355, -0.075, -0.36]); // kilt
    line(ctx, 0.05, [-0.035, -0.38, -0.075, -0.035]); // back leg
    line(ctx, 0.05, [0.05, -0.38, 0.12, -0.035]); // front leg
    line(ctx, 0.028, [-0.095, -0.014, 0.0, -0.014]); // feet
    line(ctx, 0.028, [0.1, -0.014, 0.2, -0.014]);
    ctx.fillRect(-0.005, -0.805, 0.04, 0.06); // neck
    if (offering) {
      line(ctx, 0.038, [0.06, -0.73, 0.16, -0.64, 0.25, -0.7]);
      line(ctx, 0.036, [-0.04, -0.73, 0.08, -0.62, 0.18, -0.62]);
      // the offering: a bow-harp held up
      line(ctx, 0.022, [0.24, -0.6, 0.3, -0.7, 0.29, -0.86]);
      line(ctx, 0.014, [0.24, -0.6, 0.235, -0.82]);
    } else {
      line(ctx, 0.038, [0.07, -0.73, 0.09, -0.5]);
      line(ctx, 0.038, [-0.05, -0.73, -0.06, -0.5]);
    }
    if (crown === 'anubis') {
      poly(ctx, [-0.02, -0.79, 0.04, -0.9, 0.16, -0.86, 0.17, -0.835, 0.06, -0.8]); // muzzle
      poly(ctx, [-0.02, -0.89, 0.0, -1.0, 0.035, -0.9]); // ears
      poly(ctx, [0.02, -0.9, 0.045, -0.99, 0.06, -0.89]);
      poly(ctx, [-0.06, -0.86, -0.0, -0.88, -0.01, -0.78, -0.075, -0.72, -0.09, -0.74]); // lappet
    } else {
      oval(ctx, 0.02, -0.85, 0.05, 0.06); // head
      poly(ctx, [0.06, -0.865, 0.088, -0.835, 0.06, -0.822]); // nose
      if (crown === 'nemes') {
        poly(ctx, [-0.05, -0.92, 0.065, -0.915, 0.075, -0.872, 0.03, -0.862, -0.005, -0.79, -0.06, -0.72,
          -0.09, -0.74, -0.065, -0.86]);
      } else { // double crown of Upper and Lower Egypt
        poly(ctx, [-0.045, -0.88, 0.06, -0.88, 0.065, -0.93, 0.03, -0.935, 0.025, -1.03, -0.01, -1.04, -0.04, -0.94]);
        line(ctx, 0.01, [0.06, -0.93, 0.085, -0.98]);
      }
    }
  };
  const details: Shape = (ctx) => {
    line(ctx, 0.01, [-0.05, -0.54, 0.06, -0.54]); // belt
    for (let k = 0; k < 5; k++) line(ctx, 0.006, [-0.03 + k * 0.03, -0.53, -0.04 + k * 0.04, -0.37]); // pleats
    ctx.beginPath(); // broad collar
    ctx.arc(0.01, -0.77, 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    if (crown !== 'anubis') {
      oval(ctx, 0.045, -0.855, 0.008, 0.006); // eye
      if (crown === 'nemes') {
        for (let k = 0; k < 4; k++) line(ctx, 0.005, [-0.04 + k * 0.025, -0.91, -0.06 + k * 0.02, -0.8]);
      }
    } else {
      oval(ctx, 0.07, -0.87, 0.008, 0.006);
    }
  };
  return { body, details };
}

/** Winged Isis in profile: sheath dress, horned sun disk, wings spread forward and down. */
function isis(): { body: Shape; details: Shape } {
  const wings: [number, number][][] = [
    [[0.0, -0.75], [0.12, -0.79], [0.26, -0.78], [0.38, -0.72], [0.46, -0.62], [0.34, -0.62], [0.16, -0.63], [0.04, -0.64]],
    [[0.02, -0.66], [0.16, -0.62], [0.3, -0.54], [0.4, -0.42], [0.28, -0.44], [0.12, -0.5], [0.04, -0.56]],
  ];
  const body: Shape = (ctx) => {
    for (const w of wings) poly(ctx, w.flat());
    poly(ctx, [-0.065, -0.755, 0.07, -0.755, 0.045, -0.53, -0.04, -0.53]); // torso
    poly(ctx, [-0.045, -0.54, 0.05, -0.54, 0.06, -0.3, 0.065, -0.04, -0.055, -0.04, -0.05, -0.3]); // dress
    line(ctx, 0.026, [-0.07, -0.014, 0.0, -0.014]);
    line(ctx, 0.026, [0.02, -0.014, 0.1, -0.014]);
    ctx.fillRect(-0.005, -0.805, 0.035, 0.06);
    oval(ctx, 0.02, -0.85, 0.048, 0.058);
    poly(ctx, [0.06, -0.862, 0.084, -0.835, 0.06, -0.824]);
    poly(ctx, [-0.05, -0.9, 0.06, -0.905, 0.03, -0.85, -0.02, -0.74, -0.07, -0.76]); // wig
    oval(ctx, 0.015, -0.975, 0.05, 0.05); // sun disk
    line(ctx, 0.014, [-0.055, -0.93, -0.06, -1.0, -0.03, -1.03]); // horns
    line(ctx, 0.014, [0.085, -0.93, 0.09, -1.0, 0.06, -1.03]);
    line(ctx, 0.032, [0.05, -0.72, 0.22, -0.76]); // arm along the wing
  };
  const details: Shape = (ctx) => {
    // feathers: rows of strokes along each wing
    for (const w of wings) {
      const [ax, ay] = w[0];
      const tip = w[Math.floor(w.length / 2)];
      for (let r = 1; r <= 3; r++) {
        for (let k = 1; k < 8; k++) {
          const f = k / 8;
          const x = ax + (tip[0] - ax) * f;
          const y = ay + (tip[1] - ay) * f + r * 0.035;
          line(ctx, 0.005, [x, y, x + 0.03, y + 0.04]);
        }
      }
    }
    oval(ctx, 0.045, -0.855, 0.007, 0.005);
    for (let k = 0; k < 3; k++) line(ctx, 0.005, [-0.03, -0.5 + k * 0.12, 0.05, -0.5 + k * 0.12 + 0.02]);
  };
  return { body, details };
}

/** The Apis bull in profile, sun disk between its horns, a patterned cloth on its back. */
function bull(): { body: Shape; details: Shape } {
  const body: Shape = (ctx) => {
    oval(ctx, 0, -0.5, 0.55, 0.22);
    oval(ctx, 0.25, -0.62, 0.2, 0.12); // hump
    poly(ctx, [0.38, -0.68, 0.62, -0.62, 0.74, -0.44, 0.68, -0.37, 0.5, -0.42, 0.4, -0.4]); // neck and head
    for (const [x1, x2] of [[0.38, 0.4], [0.28, 0.26], [-0.38, -0.41], [-0.27, -0.3]]) {
      line(ctx, 0.075, [x1, -0.36, x2, -0.05]);
      line(ctx, 0.05, [x2 - 0.02, -0.02, x2 + 0.04, -0.02]); // hooves
    }
    line(ctx, 0.025, [-0.54, -0.56, -0.6, -0.36, -0.58, -0.18]); // tail
    oval(ctx, -0.58, -0.17, 0.025, 0.04);
    line(ctx, 0.028, [0.56, -0.64, 0.5, -0.76, 0.54, -0.84]); // horns
    line(ctx, 0.028, [0.6, -0.64, 0.68, -0.76, 0.64, -0.84]);
    oval(ctx, 0.59, -0.86, 0.07, 0.07); // sun disk
  };
  const details: Shape = (ctx) => {
    ctx.strokeRect(-0.25, -0.7, 0.42, 0.24); // saddle cloth with a lattice
    for (let k = 1; k < 5; k++) {
      line(ctx, 0.005, [-0.25 + k * 0.084, -0.7, -0.25 + (k - 1) * 0.084, -0.46]);
      line(ctx, 0.005, [-0.25 + (k - 1) * 0.084, -0.7, -0.25 + k * 0.084, -0.46]);
    }
    oval(ctx, 0.64, -0.55, 0.012, 0.009); // eye
    line(ctx, 0.006, [0.42, -0.4, 0.46, -0.3, 0.4, -0.26]); // dewlap
    line(ctx, 0.006, [0.1, -0.33, 0.3, -0.34]);
  };
  return { body, details };
}

/** Osiris as a mummy: wrapped body, crossed arms with crook and flail, the tall atef crown. */
function osiris(): { body: Shape; details: Shape } {
  const body: Shape = (ctx) => {
    poly(ctx, [-0.06, -0.78, 0.07, -0.78, 0.085, -0.42, 0.06, -0.035, -0.05, -0.035, -0.075, -0.42]);
    ctx.fillRect(-0.005, -0.81, 0.035, 0.05);
    oval(ctx, 0.02, -0.85, 0.048, 0.058);
    poly(ctx, [0.06, -0.862, 0.084, -0.835, 0.06, -0.824]);
    poly(ctx, [-0.04, -0.9, 0.06, -0.9, 0.035, -1.05, 0.0, -1.08, -0.02, -1.05]); // atef
    poly(ctx, [-0.04, -0.9, -0.07, -1.02, -0.035, -0.98]); // its feathers
    poly(ctx, [0.06, -0.9, 0.09, -1.02, 0.055, -0.98]);
    line(ctx, 0.016, [0.0, -0.6, 0.12, -0.72, 0.1, -0.76]); // crook
    line(ctx, 0.014, [0.03, -0.6, 0.13, -0.66, 0.16, -0.6]); // flail
  };
  const details: Shape = (ctx) => {
    for (let k = 0; k < 9; k++) line(ctx, 0.005, [-0.065, -0.7 + k * 0.075, 0.08, -0.68 + k * 0.075]); // wrappings
    line(ctx, 0.008, [-0.04, -0.62, 0.07, -0.58]); // crossed arms
    oval(ctx, 0.045, -0.855, 0.007, 0.005);
  };
  return { body, details };
}

/** An offering stand: a pillar with a flared top and a round loaf on it. */
function altar(): Shape {
  return (ctx) => {
    ctx.fillRect(-0.13, -0.06, 0.26, 0.06);
    ctx.fillRect(-0.05, -0.6, 0.1, 0.55);
    poly(ctx, [-0.16, -0.68, 0.16, -0.68, 0.09, -0.6, -0.09, -0.6]);
    oval(ctx, 0, -0.71, 0.08, 0.04);
  };
}

/** The winged sun disk with two cobras, centred in a box w wide. */
function wingedDisk(): { body: Shape; details: Shape } {
  const body: Shape = (ctx) => {
    oval(ctx, 0, 0, 0.11, 0.11);
    for (const s of [1, -1]) {
      poly(ctx, [s * 0.1, -0.06, s * 0.3, -0.12, s * 0.62, -0.08, s * 0.98, 0.02, s * 0.6, 0.08, s * 0.3, 0.1, s * 0.1, 0.07]);
      line(ctx, 0.035, [s * 0.11, 0.07, s * 0.17, 0.16, s * 0.13, 0.24]); // cobra
      oval(ctx, s * 0.13, 0.26, 0.03, 0.02);
    }
  };
  const details: Shape = (ctx) => {
    for (const s of [1, -1]) {
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 9; k++) {
          const x = s * (0.16 + k * 0.08);
          const y = -0.07 + r * 0.05 + k * 0.005;
          line(ctx, 0.008, [x, y, x + s * 0.04, y + 0.045]);
        }
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, 0.07, 0, TAU);
    ctx.stroke();
  };
  return { body, details };
}

/**
 * Bare sandstone: a gentle gradient, courses of blocks and grit.
 */
export function drawStoneFace(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                              h: number, seed: number): void {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, mix(p.wallTop, p.wallLight, 0.1));
  g.addColorStop(1, mix(p.wallFace, p.wallTop, 0.4));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = alpha(p.wallMortar, 0.35);
  for (let k = 0; k < Math.round((w * h) / 60); k++) {
    const s = Math.max(1, Math.min(w, h) * 0.008);
    ctx.fillRect(x + cellNoise(seed, k, 1) * w, y + cellNoise(seed, k, 2) * h, s, s);
  }
}

/** A frieze of small sun disks under a cornice, across the top of a carved wall. */
function frieze(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number, h: number): void {
  const t = tones(p);
  ctx.fillStyle = t.shadow;
  ctx.fillRect(x, y + h - Math.max(1, h * 0.12), w, Math.max(1, h * 0.12));
  const n = Math.max(4, Math.round(w / (h * 1.1)));
  for (let k = 0; k < n; k++) {
    const cx = x + (k + 0.5) * (w / n);
    relief(ctx, p, cx, y + h * 0.55, h, 1, (c) => {
      oval(c, 0, 0, 0.3, 0.3);
      c.fillRect(-0.08, 0.2, 0.16, 0.2);
    });
  }
}

/**
 * The Apis scene, as in the main tomb: winged Isis, the bull on its altar,
 * an offering stand, and a priest with a harp. Drawn into a box of any size;
 * a frieze runs along the top.
 */
export function drawApisRelief(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number, seed = 1): void {
  drawStoneFace(ctx, p, x, y, w, h, seed);
  frieze(ctx, p, x, y, w, h * 0.13);
  const floorY = y + h * 0.93;
  const figH = h * 0.66;
  const goddess = isis();
  relief(ctx, p, x + w * 0.13, floorY, figH, 1, goddess.body, goddess.details);
  const bh = figH * 0.62;
  relief(ctx, p, x + w * 0.47, floorY - figH * 0.12, bh, 1, (c) => c.fillRect(-0.62, 0, 1.24, 0.19)); // pedestal
  const b = bull();
  relief(ctx, p, x + w * 0.47, floorY - figH * 0.12, bh, 1, b.body, b.details);
  relief(ctx, p, x + w * 0.74, floorY, figH * 0.58, 1, altar());
  const priest = man('nemes', true);
  relief(ctx, p, x + w * 0.88, floorY, figH, -1, priest.body, priest.details);
}

/**
 * Offerings before Osiris: the mummiform god, an offering stand, and a
 * pharaoh in the double crown holding up an offering.
 */
export function drawOfferingRelief(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                                   h: number, seed = 2): void {
  drawStoneFace(ctx, p, x, y, w, h, seed);
  frieze(ctx, p, x, y, w, h * 0.13);
  const floorY = y + h * 0.93;
  const figH = h * 0.66;
  const god = osiris();
  relief(ctx, p, x + w * 0.28, floorY, figH, 1, god.body, god.details);
  relief(ctx, p, x + w * 0.5, floorY, figH * 0.6, 1, altar());
  const king = man('double', true);
  relief(ctx, p, x + w * 0.72, floorY, figH, -1, king.body, king.details);
}

/** How many walls a carved procession spans, and which slice of it a wall shows (0 = leftmost). */
export interface FriezeSlice {
  length: 2 | 3;
  part: number;
}

/**
 * One wall's slice of a long carved procession that runs across 2 or 3
 * neighbouring walls (TH18). The whole scene is drawn as if the walls were
 * one, shifted so this wall shows its part, and clipped to the wall, so the
 * slices meet without a seam. Over two walls: winged Isis, a priest and a
 * pharaoh bringing offerings, an offering stand, and Osiris enthroned at the
 * right, receiving them. Over three, the Apis bull on its pedestal and a
 * figure of Anubis join the procession. Columns of hieroglyphs above the
 * figures, a frieze of sun disks along the top.
 */
export function drawProcession(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number, slice: FriezeSlice): void {
  const W = w * slice.length;
  const X = x - w * slice.part; // where the whole scene starts
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  drawStoneFace(ctx, p, X, y, W, h, 11);
  frieze(ctx, p, X, y, W, h * 0.13);
  const floorY = y + h * 0.93;
  const figH = h * 0.62;
  const at = (f: number) => X + W * f;
  const goddess = isis();
  const priest = man('nemes', true);
  const king = man('double', true);
  const god = osiris();
  if (slice.length === 2) {
    relief(ctx, p, at(0.09), floorY, figH, 1, goddess.body, goddess.details);
    relief(ctx, p, at(0.3), floorY, figH, 1, priest.body, priest.details);
    relief(ctx, p, at(0.48), floorY, figH, 1, king.body, king.details);
    relief(ctx, p, at(0.67), floorY, figH * 0.58, 1, altar());
    relief(ctx, p, at(0.85), floorY, figH, -1, god.body, god.details);
    for (const f of [0.2, 0.39, 0.57, 0.76]) glyphs(ctx, p, at(f), y + h * 0.17, h * 0.3, f * 100);
  } else {
    relief(ctx, p, at(0.06), floorY, figH, 1, goddess.body, goddess.details);
    relief(ctx, p, at(0.19), floorY, figH, 1, priest.body, priest.details);
    const bh = figH * 0.58;
    relief(ctx, p, at(0.36), floorY - figH * 0.11, bh, 1, (c) => c.fillRect(-0.62, 0, 1.24, 0.19)); // pedestal
    const b = bull();
    relief(ctx, p, at(0.36), floorY - figH * 0.11, bh, 1, b.body, b.details);
    relief(ctx, p, at(0.54), floorY, figH, 1, king.body, king.details);
    const jackal = man('anubis', false);
    relief(ctx, p, at(0.67), floorY, figH, 1, jackal.body, jackal.details);
    relief(ctx, p, at(0.79), floorY, figH * 0.58, 1, altar());
    relief(ctx, p, at(0.92), floorY, figH, -1, god.body, god.details);
    for (const f of [0.12, 0.27, 0.46, 0.6, 0.73, 0.86]) glyphs(ctx, p, at(f), y + h * 0.17, h * 0.26, f * 100);
  }
  ctx.restore();
}

/** A short column of carved hieroglyphs between two ruled lines, picked by seed. */
function glyphs(ctx: CanvasRenderingContext2D, p: ThemePalette, cx: number, top: number, h: number, seed: number): void {
  const t = tones(p);
  const w = h * 0.22;
  ctx.strokeStyle = t.groove;
  ctx.fillStyle = t.groove;
  ctx.lineWidth = Math.max(0.6, h * 0.025);
  ctx.beginPath(); // the column's ruled sides
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx - w / 2, top + h);
  ctx.moveTo(cx + w / 2, top);
  ctx.lineTo(cx + w / 2, top + h);
  ctx.stroke();
  const n = 4;
  for (let k = 0; k < n; k++) {
    const gy = top + (k + 0.5) * (h / n);
    const s = w * 0.32;
    switch (Math.floor(cellNoise(seed, k, 330) * 5)) {
      case 0: oval(ctx, cx, gy, s * 0.8, s * 0.5); break; // mouth
      case 1: ctx.fillRect(cx - s, gy - s * 0.15, s * 2, s * 0.3); break; // water line
      case 2: // reed leaf
        ctx.beginPath();
        ctx.moveTo(cx, gy - s);
        ctx.quadraticCurveTo(cx + s * 0.8, gy, cx, gy + s);
        ctx.stroke();
        break;
      case 3: // ankh
        ctx.beginPath();
        ctx.ellipse(cx, gy - s * 0.45, s * 0.35, s * 0.45, 0, 0, TAU);
        ctx.moveTo(cx - s * 0.6, gy + s * 0.05);
        ctx.lineTo(cx + s * 0.6, gy + s * 0.05);
        ctx.moveTo(cx, gy);
        ctx.lineTo(cx, gy + s);
        ctx.stroke();
        break;
      default: // a bird's outline
        ctx.beginPath();
        ctx.moveTo(cx - s, gy + s * 0.6);
        ctx.quadraticCurveTo(cx - s * 0.2, gy - s * 0.6, cx + s * 0.5, gy - s * 0.5);
        ctx.lineTo(cx + s * 0.8, gy - s * 0.2);
        ctx.moveTo(cx - s * 0.2, gy + s * 0.1);
        ctx.lineTo(cx - s * 0.2, gy + s * 0.8);
        ctx.stroke();
    }
  }
}

/** The winged sun disk carved over a doorway or along a wall. */
export function drawWingedDisk(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number): void {
  const d = wingedDisk();
  relief(ctx, p, x + w / 2, y + h * 0.45, w * 0.46, 1, d.body, d.details);
}

/**
 * The painted burial niche: an arch framed in red, a winged sun disk and a
 * garland, a mummy on a lion-headed bed between two winged goddesses, and
 * falcons on pillars at the sides. Painted on plaster, so flat colour with
 * dark outlines, faded with age.
 */
export function drawNicheMural(ctx: CanvasRenderingContext2D, p: ThemePalette, x: number, y: number, w: number,
                               h: number): void {
  const [red, green, blue, ochre, brown] = [0, 1, 2, 3, 4].map((i) => p.accents[i] ?? p.wallFace);
  const plaster = mix(p.parchment, p.wallLight, 0.35);
  const ink = p.wallMortar;
  drawStoneFace(ctx, p, x, y, w, h, 9);
  // the arched recess
  const ax = x + w * 0.04;
  const aw = w * 0.92;
  const top = y + h * 0.08;
  const archH = h * 0.18;
  const bottom = y + h * 0.95;
  const arch = new Path2D();
  arch.moveTo(ax, bottom);
  arch.lineTo(ax, top + archH);
  arch.quadraticCurveTo(ax + aw / 2, top - archH * 0.6, ax + aw, top + archH);
  arch.lineTo(ax + aw, bottom);
  arch.closePath();
  ctx.fillStyle = plaster;
  ctx.fill(arch);
  ctx.lineWidth = Math.max(1.5, w * 0.018);
  ctx.strokeStyle = red;
  ctx.stroke(arch);
  ctx.save();
  ctx.clip(arch);
  const outline = (shape: Path2D, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fill(shape);
    ctx.lineWidth = Math.max(0.8, w * 0.006);
    ctx.strokeStyle = ink;
    ctx.stroke(shape);
  };
  // winged sun disk
  const cx = x + w / 2;
  const dy = top + archH * 0.55;
  for (const s of [1, -1]) {
    for (const [row, colour] of [[0, blue], [1, green], [2, red]] as const) {
      const wing = new Path2D();
      wing.moveTo(cx + s * w * 0.04, dy + row * h * 0.018);
      wing.quadraticCurveTo(cx + s * w * 0.2, dy - h * 0.05 + row * h * 0.02, cx + s * w * (0.36 - row * 0.04), dy + row * h * 0.025);
      wing.lineTo(cx + s * w * 0.04, dy + h * 0.02 + row * h * 0.018);
      wing.closePath();
      outline(wing, colour);
    }
  }
  const disk = new Path2D();
  disk.arc(cx, dy, w * 0.035, 0, TAU);
  outline(disk, red);
  // garland swag
  ctx.strokeStyle = alpha(red, 0.85);
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, dy + h * 0.08);
  ctx.quadraticCurveTo(cx, dy + h * 0.2, x + w * 0.75, dy + h * 0.08);
  ctx.stroke();
  // lion-headed bed
  const bedY = y + h * 0.66;
  const bedL = x + w * 0.3;
  const bedR = x + w * 0.7;
  const bed = new Path2D();
  bed.rect(bedL, bedY, bedR - bedL, h * 0.05);
  outline(bed, ochre);
  for (const lx of [bedL + w * 0.03, bedR - w * 0.03]) {
    const leg = new Path2D();
    leg.rect(lx - w * 0.008, bedY + h * 0.05, w * 0.016, h * 0.13);
    outline(leg, ochre);
  }
  const lion = new Path2D();
  lion.moveTo(bedR, bedY);
  lion.lineTo(bedR + w * 0.05, bedY - h * 0.08);
  lion.lineTo(bedR + w * 0.065, bedY - h * 0.05);
  lion.lineTo(bedR + w * 0.02, bedY + h * 0.02);
  lion.closePath();
  outline(lion, ochre);
  // drapery hanging from the bed
  for (let k = 0; k < 3; k++) {
    const sw = new Path2D();
    const sx = bedL + (k + 0.15) * ((bedR - bedL) / 3);
    sw.moveTo(sx, bedY + h * 0.05);
    sw.quadraticCurveTo(sx + (bedR - bedL) / 6, bedY + h * 0.2, sx + (bedR - bedL) / 3 * 0.7, bedY + h * 0.05);
    outline(sw, alpha(green, 0.75));
  }
  // the mummy, wrapped in a lattice
  const mummy = new Path2D();
  mummy.ellipse(cx, bedY - h * 0.045, w * 0.2, h * 0.05, 0, 0, TAU);
  outline(mummy, ochre);
  ctx.save();
  ctx.clip(mummy);
  ctx.strokeStyle = alpha(blue, 0.8);
  ctx.lineWidth = Math.max(0.6, w * 0.004);
  for (let k = -12; k <= 12; k++) {
    ctx.beginPath();
    ctx.moveTo(cx + k * w * 0.02, bedY - h * 0.1);
    ctx.lineTo(cx + k * w * 0.02 + h * 0.1, bedY);
    ctx.moveTo(cx + k * w * 0.02, bedY);
    ctx.lineTo(cx + k * w * 0.02 + h * 0.1, bedY - h * 0.1);
    ctx.stroke();
  }
  ctx.restore();
  const mask = new Path2D();
  mask.ellipse(cx - w * 0.19, bedY - h * 0.05, w * 0.035, h * 0.04, 0, 0, TAU);
  outline(mask, ochre);
  // two winged goddesses, facing the mummy
  for (const s of [-1, 1]) {
    const gx = cx + s * w * 0.3;
    const feet = bottom - h * 0.05;
    const fh = h * 0.5;
    const dress = new Path2D();
    dress.moveTo(gx - fh * 0.06, feet - fh * 0.75);
    dress.lineTo(gx + fh * 0.06, feet - fh * 0.75);
    dress.lineTo(gx + fh * 0.08, feet);
    dress.lineTo(gx - fh * 0.08, feet);
    dress.closePath();
    outline(dress, s < 0 ? green : red);
    const head = new Path2D();
    head.ellipse(gx, feet - fh * 0.84, fh * 0.055, fh * 0.065, 0, 0, TAU);
    outline(head, brown);
    const wing = new Path2D();
    wing.moveTo(gx, feet - fh * 0.7);
    wing.quadraticCurveTo(gx - s * fh * 0.15, feet - fh * 0.95, gx - s * fh * 0.45, feet - fh * 0.62);
    wing.quadraticCurveTo(gx - s * fh * 0.2, feet - fh * 0.6, gx, feet - fh * 0.55);
    wing.closePath();
    outline(wing, blue);
    // falcon on a pillar at the edge
    const fx = cx + s * w * 0.43;
    const pillar = new Path2D();
    pillar.rect(fx - w * 0.025, feet - fh * 0.42, w * 0.05, fh * 0.42);
    outline(pillar, alpha(red, 0.8));
    const falcon = new Path2D();
    falcon.moveTo(fx - s * w * 0.02, feet - fh * 0.42);
    falcon.quadraticCurveTo(fx - s * w * 0.04, feet - fh * 0.6, fx, feet - fh * 0.66);
    falcon.lineTo(fx + s * w * 0.015, feet - fh * 0.6);
    falcon.quadraticCurveTo(fx + s * w * 0.03, feet - fh * 0.5, fx + s * w * 0.02, feet - fh * 0.42);
    falcon.closePath();
    outline(falcon, brown);
  }
  // age: faded and darker towards the edges
  const age = ctx.createRadialGradient(cx, y + h * 0.55, h * 0.2, cx, y + h * 0.55, w * 0.7);
  age.addColorStop(0, alpha(p.parchment, 0.12));
  age.addColorStop(1, alpha(p.wallFace, 0.45));
  ctx.fillStyle = age;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

