/**
 * A theme is a skin (DECISIONS TH1): it changes how a maze looks, never what
 * happens in it. Any theme can be drawn on any maze, in 2D or in 3D.
 *
 * Pattern: the theme objects are plain data read by both renderers, so adding a
 * fifth theme is one new file plus one line in THEMES (theme-registry.ts).
 */
export type ThemeId = 'catacombs' | 'library' | 'sunken' | 'lighthouse';
export type ViewMode = '2d' | '3d';

/** How the hero moves between cells; the sunken theme swims. */
export type HeroMotion = 'walk' | 'swim';

/** A character drawn by both views: a 5x4 sprite sheet and a GLB model. */
export interface CharacterArt {
  /** Sheet of 5 columns x 4 rows of 128 px frames; rows: down, left, right, up. */
  sprite: string;
  /** Static GLB model (no animations); the renderer adds bobbing and turning. */
  model: string;
  /** Height of the 3D model in cells (1 = one cell). */
  height: number;
  /** Extra rotation (radians) so the model faces +z when the hero moves DOWN. */
  modelYaw: number;
  /** Below 1 for see-through characters (the ghost), in both views. */
  opacity?: number;
  /**
   * A faint glow round the character (the ghost), #rrggbb. A glowing character
   * also floats a little above the floor and drifts.
   */
  glow?: string;
}

/** All colours of one theme. Renderers read these; no colour is written in renderer code. */
export interface ThemePalette {
  background: string;
  floor: string; floorGap: string; floorLight: string;
  wallTop: string; wallFace: string; wallMortar: string; wallLight: string;
  wellRim: string; pit: string;
  loophole: string; loopholeGlow: string;
  exitLight: string; entrance: string;
  gem: string; gemLight: string; gemDark: string;
  lantern: string; lanternGlow: string;
  /** Darkness laid over explored cells and the lantern's edge: rgba with alpha. */
  shade: string;
  lampFlame: string;
  /** Paper, papyrus and scroll colour. */
  parchment: string;
  /** Small accent colours for props (book spines, paintings); may be empty. */
  accents: readonly string[];
}

/**
 * Water instead of air (the sunken city): both views tint everything blue,
 * add drifting particles and rising bubbles, and the 3D view adds fog and
 * light shafts from the surface. Themes without it are "dry".
 */
export interface Atmosphere {
  /** Colour laid over the whole view, rgba with a low alpha. */
  tint: string;
  /** The water's own colour: 3D fog and background (#rrggbb). */
  water: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  /** Name shown to the player. */
  title: string;
  /** One line for the theme picker. */
  tagline: string;
  palette: ThemePalette;
  hero: CharacterArt;
  enemy: CharacterArt;
  enemyName: string;
  gemName: string;
  heroMotion: HeroMotion;
  /** Set for the underwater theme only. */
  atmosphere?: Atmosphere;
}
