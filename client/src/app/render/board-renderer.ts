import { Direction } from '../models';
import { ThemeDefinition, ViewMode } from '../theme/theme';
import { Scene } from './scene';

/**
 * Draws a maze scene into a host element. Pattern: Strategy. The 2D canvas
 * renderer and the 3D third-person renderer are interchangeable behind this
 * interface, so the maze view component never knows which one it holds.
 */
export interface BoardRenderer {
  /**
   * Creates the canvas inside the host and loads the theme's art.
   *
   * @param host an empty element with a size; the renderer fills it
   * @returns resolves when the renderer is ready to draw
   */
  mount(host: HTMLElement): Promise<void>;

  /**
   * Shows a new scene. Called once per server answer. The renderer animates
   * the hero from where it was; enemies jump (no enemy ids yet, DECISIONS TH8).
   *
   * @param scene the scene built from the latest GameStateDto
   */
  update(scene: Scene): void;

  /**
   * Tells the renderer where the player is looking (TH17). The 3D view turns
   * its camera and the hero; the 2D view, which always shows north up, ignores it.
   *
   * @param heading the direction the camera looks
   */
  setHeading(heading: Direction): void;

  /** Re-measures the host after its size changed. */
  resize(): void;

  /** Stops the animation loop and frees the canvas and GPU memory. */
  destroy(): void;
}

/** Options both renderers understand. */
export interface RendererOptions {
  /** true when the user asked for reduced motion (U6): no tweens, no flicker. */
  reducedMotion: boolean;
}

/**
 * Creates the renderer for a view. Pattern: Factory. Three.js is loaded with a
 * dynamic import, so players who stay in 2D never download it.
 *
 * @param mode '2d' or '3d'
 * @param theme the theme to draw
 * @param options shared options
 * @returns a renderer, not yet mounted
 */
export async function createBoardRenderer(
  mode: ViewMode,
  theme: ThemeDefinition,
  options: RendererOptions,
): Promise<BoardRenderer> {
  if (mode === '3d') {
    const { ThirdPersonRenderer } = await import('./view3d/third-person-renderer');
    return new ThirdPersonRenderer(theme, options);
  }
  const { CanvasRenderer } = await import('./canvas2d/canvas-renderer');
  return new CanvasRenderer(theme, options);
}
