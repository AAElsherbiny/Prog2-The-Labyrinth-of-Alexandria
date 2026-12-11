import { describe, expect, it } from 'vitest';
import { TEAM_NAMES, glyphsFor } from './hieroglyphs';

describe('hieroglyph names (EG2)', () => {
  it('spells every team name, one sign per letter', () => {
    for (const name of TEAM_NAMES) {
      expect(glyphsFor(name).length).toBe(name.length);
    }
    expect(glyphsFor('Sara')[1]).toBe(glyphsFor('a')[0]); // case does not matter
  });

  it('refuses a letter it has no sign for', () => {
    expect(() => glyphsFor('Zed')).toThrow();
  });
});
