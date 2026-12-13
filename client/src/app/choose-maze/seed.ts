/** A seed field's value: empty (the server picks a seed), a usable seed, or invalid. */
export type SeedInput = { ok: true; seed: number | null } | { ok: false };

/**
 * Reads the optional seed the player typed (S12): blank means none; otherwise
 * a whole number, possibly negative, within JavaScript's safe range, because
 * larger JSON numbers lose digits before they reach Java's long.
 *
 * @param text the field's text
 * @return the seed, null for none, or invalid
 */
export function parseSeed(text: string): SeedInput {
  const t = text.trim();
  if (t === '') {
    return { ok: true, seed: null };
  }
  if (!/^-?\d+$/.test(t)) {
    return { ok: false };
  }
  const n = Number(t);
  return Number.isSafeInteger(n) ? { ok: true, seed: n } : { ok: false };
}
