import { Injectable, computed, signal } from '@angular/core';
import { ThemeDefinition, ThemeId, ViewMode } from './theme';
import { isThemeId, themeById } from './theme-registry';

const MODE_KEY = 'labyrinth.viewMode';
const THEME_KEY = 'labyrinth.theme';

/**
 * The player's presentation choices: 2D or 3D, and which theme to draw.
 * Remembered in the browser so a reload keeps them. Holds no game data.
 *
 * Storage can be missing or throw (private mode, blocked cookies), so every
 * access is wrapped: the choice then simply lasts until the tab closes.
 */
@Injectable({ providedIn: 'root' })
export class ViewSettingsService {
  private readonly modeSignal = signal<ViewMode>(readMode());
  private readonly themeIdSignal = signal<ThemeId>(themeById(read(THEME_KEY)).id);

  /** The current view, '2d' or '3d'. */
  readonly mode = this.modeSignal.asReadonly();
  /** The current theme, always a registered one. */
  readonly theme = computed<ThemeDefinition>(() => themeById(this.themeIdSignal()));

  /**
   * Switches between the 2D and the 3D view.
   *
   * @param mode the view to show from now on
   */
  setMode(mode: ViewMode): void {
    this.modeSignal.set(mode);
    write(MODE_KEY, mode);
  }

  /**
   * Chooses the theme. Story mode calls this at the start of each chapter.
   *
   * @param id a registered theme id
   * @throws Error if no theme has this id (a programming error, not player input)
   */
  setTheme(id: ThemeId): void {
    if (!isThemeId(id)) {
      throw new Error(`Unknown theme: ${id}`);
    }
    this.themeIdSignal.set(id);
    write(THEME_KEY, id);
  }
}

function readMode(): ViewMode {
  return read(MODE_KEY) === '3d' ? '3d' : '2d';
}

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    /* storage unavailable: keep the choice in memory only */
  }
}
