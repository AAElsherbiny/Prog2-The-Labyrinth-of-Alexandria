/** Small colour helpers for the renderers. Colours come from the theme palette (#rrggbb). */

function parse(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/**
 * Blends two colours.
 *
 * @param a first colour, #rrggbb
 * @param b second colour, #rrggbb
 * @param t 0 gives a, 1 gives b
 * @returns the blend as rgb(...)
 */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const k = Math.min(1, Math.max(0, t));
  return `rgb(${Math.round(r1 + (r2 - r1) * k)}, ${Math.round(g1 + (g2 - g1) * k)}, ${Math.round(b1 + (b2 - b1) * k)})`;
}

/**
 * Makes a colour see-through.
 *
 * @param hex colour, #rrggbb
 * @param alpha 0 (invisible) to 1 (solid)
 * @returns the colour as rgba(...)
 */
export function alpha(hex: string, alpha: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
}
