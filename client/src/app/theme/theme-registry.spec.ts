import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEMES, isThemeId, themeById } from './theme-registry';

describe('theme registry', () => {
  it('finds the catacombs and the library, in story order', () => {
    expect(themeById('catacombs').title).toBe('The Forgotten Catacombs');
    expect(themeById('library').title).toBe('The Lost Library');
    expect(THEMES.map((t) => t.id)).toEqual(['catacombs', 'library', 'sunken', 'lighthouse']);
    expect(isThemeId('library')).toBe(true);
  });

  it('falls back to the default theme for unknown or missing ids', () => {
    expect(themeById('atlantis')).toBe(DEFAULT_THEME);
    expect(themeById(null)).toBe(DEFAULT_THEME);
    expect(isThemeId('atlantis')).toBe(false);
  });

  it('has unique ids and a complete palette of #rrggbb colours (shade may be rgba)', () => {
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
    for (const theme of THEMES) {
      for (const [name, value] of Object.entries(theme.palette)) {
        const values: string[] = Array.isArray(value) ? value : [value];
        for (const v of values) {
          const ok = name === 'shade' ? /^rgba\(/.test(v) : /^#[0-9a-f]{6}$/i.test(v);
          expect(ok, `${theme.id}.${name} = ${v}`).toBe(true);
        }
      }
    }
  });
});
