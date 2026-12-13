/**
 * The team's names, carved on a statue's plinth in the catacombs (EG2). Spelled
 * with the Egyptian one-consonant signs, the way Egyptologists write foreign
 * names, simplified to outlines: A vulture, B foot, D hand, U and O quail chick,
 * L lion, H reed shelter, S folded cloth, M owl, R mouth, E reed leaf.
 */
export const TEAM_NAMES = ['Abdullah', 'Basmala', 'Sara', 'Mohamed'] as const;

/** Outline of each sign in a 24×24 box, as SVG path data (stroke only). */
export const GLYPHS: Record<string, string> = {
  A: 'M5,20 L8,12 Q10,7 14,6 Q17,5 18,8 L16,9 Q15,14 18,20 M10,12 L16,12 M8,20 L12,20',
  B: 'M8,4 L8,18 Q8,20 10,20 L19,20 Q20,18 18,17 L11,16 L11,4',
  D: 'M3,12 H17 Q21,12 21,15 H6 Q3,15 3,12 Z M17,12 L19,9',
  U: 'M6,18 Q5,10 11,8 Q12,4 16,5 L18,7 L15,8 Q17,13 14,18 Z M8,18 L7,21 M12,18 L12,21',
  L: 'M3,18 H20 M5,18 Q5,12 10,12 H16 Q17,8 19,9 Q21,11 19,13 L19,18 M5,13 Q2,11 4,9',
  H: 'M5,20 V6 H19 V20 M5,20 H12',
  S: 'M10,3 Q14,6 10,9 V21 M14,9 V21 M10,21 H14',
  M: 'M7,20 V11 Q7,5 12,5 Q16,5 16,9 L18,10 L16,11 V20 M9,9 h2 M7,20 L5,22 M16,20 L18,22',
  R: 'M3,12 Q12,5 21,12 Q12,19 3,12 Z',
  E: 'M12,3 Q17,10 12,21 Q9,12 12,3 Z M12,6 V19',
};
GLYPHS['O'] = GLYPHS['U'];

/**
 * The signs that spell a name, one per letter.
 *
 * @param name a name made of the letters in GLYPHS (any case)
 * @return the path data of each letter's sign, in order
 * @throws Error if a letter has no sign
 */
export function glyphsFor(name: string): string[] {
  return [...name.toUpperCase()].map((letter) => {
    const glyph = GLYPHS[letter];
    if (!glyph) {
      throw new Error(`No sign for the letter ${letter}`);
    }
    return glyph;
  });
}
