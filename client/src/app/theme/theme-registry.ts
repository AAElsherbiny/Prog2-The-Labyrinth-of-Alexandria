import { ThemeDefinition, ThemeId } from './theme';
import { CATACOMBS } from './themes/catacombs.theme';

/**
 * Every theme the player can pick, in story order. The other three are added
 * here as they are built; nothing else changes.
 */
export const THEMES: readonly ThemeDefinition[] = [CATACOMBS];

/** The theme used when nothing (or something unknown) is stored. */
export const DEFAULT_THEME: ThemeDefinition = CATACOMBS;

/**
 * Finds a theme by id.
 *
 * @param id a theme id, possibly from local storage, so possibly stale or unknown
 * @returns the theme, or {@link DEFAULT_THEME} if no theme has that id
 */
export function themeById(id: string | null | undefined): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}

/**
 * Tells whether a string names a registered theme.
 *
 * @param id any string
 * @returns true if {@link THEMES} contains a theme with this id
 */
export function isThemeId(id: string | null | undefined): id is ThemeId {
  return THEMES.some((t) => t.id === id);
}
