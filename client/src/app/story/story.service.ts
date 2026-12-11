import { Injectable, computed, signal } from '@angular/core';
import { MazeSummaryDto, ScoreDto, StartGameRequest } from '../models';
import { CHAPTERS, Chapter } from './story-chapters';

/** Where a story stands. Kept for the tab's life, so a reload of the game page keeps it (S7). */
export interface StoryProgress {
  playerName: string;
  /** The current chapter, 0-based. */
  index: number;
  /** The id of the current chapter's game, once started. */
  gameId: string | null;
  /** The score the server sent for each chapter won, by chapter (ST5). */
  scores: (ScoreDto | null)[];
  /** Lives lost in the whole story so far, counted from the server's LifeLost events (EG6). */
  livesLost: number;
}

const KEY = 'labyrinth.story';

/**
 * Story mode's progress (ST1 to ST6): which chapter the player is on, which
 * game belongs to it, and the scores of the chapters already won.
 *
 * It is flow, not rules (ST2): it never decides that a chapter was won or a
 * life lost. It moves on only after the server has reported WON, and the
 * scores it adds up are the ones the server sent. It holds no game state;
 * starting the games is `StoryLauncher`'s job.
 */
@Injectable({ providedIn: 'root' })
export class StoryService {
  private readonly progressSignal = signal<StoryProgress | null>(load());

  /** The story in progress, or null when the player is in "choose a maze" mode. */
  readonly progress = this.progressSignal.asReadonly();
  /** The current chapter, or null with no story. */
  readonly chapter = computed<Chapter | null>(() => {
    const p = this.progressSignal();
    return p ? CHAPTERS[p.index] : null;
  });
  /** True once every chapter has been won. */
  readonly complete = computed(() => {
    const p = this.progressSignal();
    return !!p && p.scores.length === CHAPTERS.length && p.scores.every((s) => s !== null);
  });

  /**
   * Starts a new story at chapter 1, forgetting any story in progress.
   *
   * @param playerName the name sent with every chapter's game
   * @throws Error if the name is blank (the page validates it first)
   */
  begin(playerName: string): void {
    const name = playerName.trim();
    if (!name) {
      throw new Error('A story needs a player name');
    }
    this.save({ playerName: name, index: 0, gameId: null, scores: CHAPTERS.map(() => null), livesLost: 0 });
  }

  /**
   * The request that starts the current chapter's game (ST2): its level, and
   * the maze for this chapter. Which maze each chapter uses is still open
   * (ST7); until it is decided, chapter i takes the i-th maze of the list,
   * going round again when there are fewer mazes than chapters.
   *
   * @param mazes the mazes the server ships, in its order
   * @return the request, with no seed (the server picks one)
   * @throws Error if there is no story, or the list is empty
   */
  request(mazes: readonly MazeSummaryDto[]): StartGameRequest {
    const p = this.require();
    if (mazes.length === 0) {
      throw new Error('The server lists no mazes');
    }
    return { playerName: p.playerName, mazeId: mazes[p.index % mazes.length].id, level: CHAPTERS[p.index].level };
  }

  /**
   * Remembers which game is the current chapter's.
   *
   * @param gameId the id the server gave it
   * @throws Error if there is no story
   */
  attach(gameId: string): void {
    this.save({ ...this.require(), gameId });
  }

  /**
   * Whether a game is the current chapter's, so the game page knows to show
   * story buttons on its end panel.
   *
   * @param gameId a game's id
   * @return true if a story is running and this is its current game
   */
  owns(gameId: string): boolean {
    return this.progressSignal()?.gameId === gameId;
  }

  /**
   * Records the current chapter as won, with the score the server sent (ST5).
   * Call it only when the server has reported WON for the chapter's game.
   * Recording twice keeps the latest score.
   *
   * @param gameId the game the server reported WON
   * @param score the score in that state
   * @throws Error if that game is not the current chapter's
   */
  recordWin(gameId: string, score: ScoreDto): void {
    const p = this.require();
    if (p.gameId !== gameId) {
      throw new Error(`Game ${gameId} is not the current chapter's`);
    }
    const scores = [...p.scores];
    scores[p.index] = score;
    this.save({ ...p, scores });
  }

  /**
   * Moves on to the next chapter, after the current one was won.
   *
   * @return the next chapter, or null if the current one was the last
   * @throws Error if there is no story or the current chapter was not won
   */
  advance(): Chapter | null {
    const p = this.require();
    if (!p.scores[p.index]) {
      throw new Error('The current chapter has not been won');
    }
    if (p.index + 1 >= CHAPTERS.length) {
      return null;
    }
    this.save({ ...p, index: p.index + 1, gameId: null });
    return CHAPTERS[p.index + 1];
  }

  /**
   * The story's total score (ST5): each value summed over the chapters won.
   *
   * @return the sums; all zero with no story
   */
  totals(): ScoreDto {
    const won = (this.progressSignal()?.scores ?? []).filter((s): s is ScoreDto => s !== null);
    const sum = (f: keyof ScoreDto) => won.reduce((total, s) => total + s[f], 0);
    return {
      gemsCollected: sum('gemsCollected'), turns: sum('turns'),
      livesRemaining: sum('livesRemaining'), elapsedSeconds: sum('elapsedSeconds'),
    };
  }

  /**
   * Counts a life lost in the current chapter's game (EG6). Call it for each
   * LifeLost event the server sends for that game.
   *
   * @throws Error if there is no story
   */
  recordLifeLost(): void {
    const p = this.require();
    this.save({ ...p, livesLost: p.livesLost + 1 });
  }

  /** Leaves the story (the player chose "choose a maze" or gave up). */
  quit(): void {
    this.save(null);
  }

  private require(): StoryProgress {
    const p = this.progressSignal();
    if (!p) {
      throw new Error('No story in progress');
    }
    return p;
  }

  private save(p: StoryProgress | null): void {
    this.progressSignal.set(p);
    try {
      if (p) globalThis.sessionStorage?.setItem(KEY, JSON.stringify(p));
      else globalThis.sessionStorage?.removeItem(KEY);
    } catch {
      // no storage (private mode): the story lasts until the page reloads
    }
  }
}

/** Reads a saved story; anything malformed counts as none. */
function load(): StoryProgress | null {
  try {
    const p = JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? 'null') as StoryProgress | null;
    const ok = !!p && typeof p.playerName === 'string' && Number.isInteger(p.index) && p.index >= 0
      && p.index < CHAPTERS.length && Array.isArray(p.scores) && p.scores.length === CHAPTERS.length;
    return ok ? { ...p, livesLost: Number.isInteger(p.livesLost) ? p.livesLost : 0 } : null;
  } catch {
    return null;
  }
}
