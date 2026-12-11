import { GLYPHS } from '../../achievements/hieroglyphs';

/** Gold for the secrets' highlights, the same in every theme. */
const GOLD = '#d6b25c';
const GOLD_LIGHT = '#f0d48e';

/**
 * The old book sticking out of a bookshelf (EG1), drawn on the shelf's face:
 * a red leather spine with gold bands, pulled a little out of the row so its
 * top shows, and a faint gold glow round it. Once found, an empty dark slot.
 *
 * @param x the face's left edge
 * @param y the face's top edge
 * @param w the face's width
 * @param h the face's height
 * @param found true once the book has been taken
 */
export function drawOddBook(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
                            found: boolean): void {
  const bw = w * 0.13;
  const bh = h * 0.62;
  const bx = x + w * 0.58;
  const by = y + h * 0.88 - bh; // stands on the face's lower shelf line
  if (found) {
    ctx.fillStyle = '#0c0704';
    ctx.fillRect(bx, by, bw, bh);
    return;
  }
  const glow = ctx.createRadialGradient(bx + bw / 2, by + bh / 2, 0, bx + bw / 2, by + bh / 2, w * 0.4);
  glow.addColorStop(0, 'rgba(240, 199, 106, 0.35)');
  glow.addColorStop(1, 'rgba(240, 199, 106, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  const out = h * 0.12; // how far it is pulled out (drawn lower, as the 3/4 view shows depth)
  ctx.fillStyle = '#e6d7b4'; // the page edges on top
  ctx.beginPath();
  ctx.moveTo(bx, by + out);
  ctx.lineTo(bx + bw, by + out);
  ctx.lineTo(bx + bw, by);
  ctx.lineTo(bx, by);
  ctx.fill();
  ctx.fillStyle = '#6e241b';
  ctx.fillRect(bx, by + out, bw, bh);
  ctx.strokeStyle = GOLD_LIGHT;
  ctx.lineWidth = Math.max(1, w * 0.015);
  ctx.strokeRect(bx, by + out, bw, bh);
  ctx.fillStyle = GOLD;
  for (const f of [0.2, 0.75]) {
    ctx.fillRect(bx, by + out + bh * f, bw, Math.max(1, bh * 0.06));
  }
}

/**
 * The cartouche of the team's names (EG2) on a statue's plinth, seen as a
 * carved oval with a tie at one end and the first sign of each name: vulture
 * (Abdullah), foot (Basmala), folded cloth (Sara), owl (Mohamed). Once found
 * the signs are filled with gold.
 *
 * @param cx the oval's centre
 * @param cy the oval's centre
 * @param w the oval's width
 * @param h the oval's height
 * @param stone the stone colour to carve it in
 * @param found true once the names have been read
 */
export function drawCartouche(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number,
                              stone: string, groove: string, found: boolean): void {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + r, cy - r);
  ctx.lineTo(cx + w / 2 - r, cy - r);
  ctx.arc(cx + w / 2 - r, cy, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(cx - w / 2 + r, cy + r);
  ctx.arc(cx - w / 2 + r, cy, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = stone;
  ctx.fill();
  ctx.strokeStyle = groove;
  ctx.lineWidth = Math.max(1, h * 0.08);
  ctx.stroke();
  ctx.beginPath(); // the tie at the end of the rope
  ctx.moveTo(cx + w / 2 + h * 0.08, cy - r * 0.8);
  ctx.lineTo(cx + w / 2 + h * 0.08, cy + r * 0.8);
  ctx.stroke();
  const signs = ['A', 'B', 'S', 'M'];
  const size = Math.min(h * 0.75, (w - h * 0.6) / signs.length);
  const left = cx - (size * signs.length) / 2;
  ctx.save();
  ctx.strokeStyle = found ? GOLD_LIGHT : groove;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  signs.forEach((letter, i) => {
    ctx.save();
    ctx.translate(left + i * size, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.lineWidth = 2.2;
    ctx.stroke(new Path2D(GLYPHS[letter]));
    ctx.restore();
  });
  ctx.restore();
}

/** Where the spilled coins land, as fractions of the cell (fixed, not random). */
const SPILL: readonly [number, number][] = [
  [0.22, 0.62], [0.38, 0.78], [0.55, 0.6], [0.7, 0.8], [0.84, 0.58], [0.46, 0.46], [0.3, 0.9], [0.64, 0.42],
  [0.78, 0.7], [0.16, 0.8],
];

/**
 * The toppling stack of gold coins on the sea bed (EG3): a tall leaning
 * column of coins, or once the hero has stepped there, coins spilled across
 * the cell with two left standing.
 *
 * @param x the cell's left edge
 * @param y the cell's top edge
 * @param t the cell's size
 * @param found true once spilled
 */
export function drawCoinStack(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, found: boolean): void {
  const coin = (cx: number, cy: number, rx: number) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = '#7a5a18';
    ctx.lineWidth = Math.max(1, t * 0.015);
    ctx.stroke();
  };
  const rx = t * 0.14;
  if (found) {
    for (const [fx, fy] of SPILL) coin(x + fx * t, y + fy * t, rx * 0.8);
    coin(x + t * 0.5, y + t * 0.66, rx);
    coin(x + t * 0.5, y + t * 0.62, rx);
    return;
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + t * 0.5, y + t * 0.8, rx * 1.3, rx * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const n = 12;
  for (let i = 0; i < n; i++) {
    const lean = (i / n) ** 1.6 * t * 0.3; // leans more the higher it goes
    coin(x + t * 0.5 + lean, y + t * 0.8 - i * t * 0.055, rx);
  }
}
