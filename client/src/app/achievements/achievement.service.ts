import { Injectable, computed, signal } from '@angular/core';
import { ACHIEVEMENTS, AchievementId } from './achievements';

const KEY = 'labyrinth.achievements';

/**
 * Which achievements the player has (EG5). Kept in the browser only: they are
 * a reward for exploring, not part of the game, so the server never hears of
 * them and they change no life, score or turn (D8).
 */
@Injectable({ providedIn: 'root' })
export class AchievementService {
  private readonly unlockedSignal = signal<ReadonlySet<AchievementId>>(read());

  /** The achievements unlocked so far. */
  readonly unlocked = this.unlockedSignal.asReadonly();
  /** How many of the six are unlocked. */
  readonly count = computed(() => this.unlockedSignal().size);
  /** How many there are. */
  readonly total = ACHIEVEMENTS.length;

  /**
   * Unlocks an achievement.
   *
   * @param id the achievement
   * @return true if it was new, false if the player already had it
   */
  unlock(id: AchievementId): boolean {
    if (this.unlockedSignal().has(id)) {
      return false;
    }
    const next = new Set(this.unlockedSignal()).add(id);
    this.unlockedSignal.set(next);
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify([...next]));
    } catch {
      // no storage: kept until the page reloads
    }
    return true;
  }

  /**
   * Locks all six again, for a fresh run (a demo, a new player on the same
   * computer). Stories and secrets already found in this tab are untouched.
   */
  reset(): void {
    this.unlockedSignal.set(new Set());
    try {
      globalThis.localStorage?.removeItem(KEY);
    } catch {
      // no storage: nothing was saved
    }
  }

  /**
   * Whether an achievement is unlocked.
   *
   * @param id the achievement
   * @return true once unlocked
   */
  has(id: AchievementId): boolean {
    return this.unlockedSignal().has(id);
  }
}

/** Reads the saved list, keeping only known ids. */
function read(): ReadonlySet<AchievementId> {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '[]') as unknown;
    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    return new Set(Array.isArray(saved) ? saved.filter((id): id is AchievementId => ids.has(id)) : []);
  } catch {
    return new Set();
  }
}
