/** Small colour helpers for the renderers. Colours come from the theme palette (#rrggbb) or from mix(). */

/**
 * Reads #rrggbb, or rgb(r, g, b) as returned by mix(), so blends can be blended again.
 *
 * @throws Error for any other format (an unreadable colour would otherwise be silently ignored by the canvas)
 */
function parse(colour: string): [number, number, number] {
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(colour);
  if (rgb) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  }
  const hex = /^#([0-9a-f]{6})$/i.exec(colour);
  if (!hex) {
    throw new Error(`Unreadable colour: ${colour}`);
  }
  const h = hex[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/**
 * Blends two colours.
 *
 * @param a first colour, #rrggbb or rgb(...)
 * @param b second colour, #rrggbb or rgb(...)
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
 * @param hex colour, #rrggbb or rgb(...)
 * @param alpha 0 (invisible) to 1 (solid)
 * @returns the colour as rgba(...)
 */
export function alpha(hex: string, alpha: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
}
