import { Injectable, inject, signal } from '@angular/core';
import { GAME_PORT } from '../game-port';
import { Direction, GameStateDto } from '../models';
import { painterFor } from '../render/canvas2d/painter-registry';
import { TilePainter } from '../render/canvas2d/tile-painter';
import { toScene } from '../render/scene';
import { Secret, SecretKind, pickSecret } from '../render/secret';
import { StoryService } from '../story/story.service';
import { ThemeId } from '../theme/theme';
import { ViewSettingsService } from '../theme/view-settings.service';
import { AchievementId } from './achievements';
import { AchievementService } from './achievement.service';

/** What a secret card shows: one of the three hidden things, or the lighthouse (EG4). */
export type CardKind = SecretKind | 'singleton';

/** The card on screen, and whether its achievement was new. */
export interface OpenCard {
  kind: CardKind;
  fresh: boolean;
}

/** Which secret hides in which theme's chapter. */
const SECRET_OF: Partial<Record<ThemeId, SecretKind>> = { catacombs: 'plinth', library: 'shelf', sunken: 'coins' };
/** The achievement each card unlocks. */
export const ACHIEVEMENT_OF: Record<CardKind, AchievementId> = {
  plinth: 'honours', shelf: 'knowledge', coins: 'stack-overflow', singleton: 'singleton',
};
/** Knocks on a secret wall that open it (EG1). */
export const KNOCKS = 3;

const STEP: Record<Direction, [number, number]> = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
const KEY = 'labyrinth.secrets';

/**
 * Story mode's secrets (EG1 to EG4): where this chapter's secret is, the
 * knocks on it, stepping on the coins, and the card that opens. Only in a
 * story chapter's game; "choose a maze" games have none.
 *
 * It decides nothing about the game (D8): knocks are moves into a wall, which
 * the server would refuse without using a turn (R15), so they are not sent at
 * all, like turning in 3D (TH17); the coins are found from the hero position
 * the server sent. Lives lost in the story are counted from the server's events.
 */
@Injectable({ providedIn: 'root' })
export class SecretService {
  private readonly story = inject(StoryService);
  private readonly achievements = inject(AchievementService);
  private readonly view = inject(ViewSettingsService);

  /** This chapter's secret, once one has been seen; null outside story mode. */
  readonly secret = signal<Secret | null>(null);
  /** The secret card on screen, or null. */
  readonly card = signal<OpenCard | null>(null);
  /** Knocks so far on the secret wall (0 to 2), for the "Knock." hint. */
  readonly knocks = signal(0);

  private state: GameStateDto | null = null;
  private painter: { theme: ThemeId; painter: TilePainter } | null = null;
  private memory: Record<string, Secret> = read().secrets;
  /** Games in which the lighthouse card was already shown. */
  private watched = new Set<string>(read().watched);

  constructor() {
    // Optional so views can use this service where no game is wired (tests, previews of one view).
    inject(GAME_PORT, { optional: true })?.events().subscribe((event) => {
      if (event.type === 'LifeLost' && this.state && this.story.owns(this.state.gameId)) {
        this.story.recordLifeLost();
      }
    });
  }

  /**
   * Takes the latest state: finds or keeps this chapter's secret, and opens
   * the coins when the hero stands on them.
   *
   * @param state the state exactly as the server sent it
   */
  observe(state: GameStateDto): void {
    const changed = this.state?.gameId !== state.gameId;
    this.state = state;
    if (changed) this.knocks.set(0);
    const theme = this.view.theme();
    const kind = SECRET_OF[theme.id];
    if (!kind || !this.story.owns(state.gameId)) {
      this.secret.set(null);
      return;
    }
    if (this.painter?.theme !== theme.id) {
      this.painter = { theme: theme.id, painter: painterFor(theme) };
    }
    let secret = pickSecret(kind, toScene(state), this.painter.painter, this.memory[state.gameId] ?? null);
    if (secret && kind === 'coins' && !secret.found && state.hero.x === secret.x && state.hero.y === secret.y) {
      secret = { ...secret, found: true };
      this.open('coins');
    }
    if (secret && secret !== this.memory[state.gameId]) {
      this.remember(state.gameId, secret);
    }
    this.secret.set(secret);
  }

  /**
   * Called by the game page before it sends a move. Takes the move instead
   * when a secret card is open (keys must not move the hero behind it) or when
   * the move is a knock on the secret wall.
   *
   * @param direction the map direction about to be sent
   * @return true if the move was taken here and must not be sent
   */
  intercept(direction: Direction): boolean {
    if (this.card()) {
      return true;
    }
    const secret = this.secret();
    const state = this.state;
    if (!secret || secret.found || secret.kind === 'coins' || !state || state.status !== 'RUNNING') {
      this.knocks.set(0);
      return false;
    }
    const [dx, dy] = STEP[direction];
    if (state.hero.x + dx !== secret.x || state.hero.y + dy !== secret.y) {
      this.knocks.set(0);
      return false;
    }
    const knocks = this.knocks() + 1;
    if (knocks < KNOCKS) {
      this.knocks.set(knocks);
      return true;
    }
    this.knocks.set(0);
    const found = { ...secret, found: true };
    this.remember(state.gameId, found);
    this.secret.set(found);
    this.open(secret.kind);
    return true;
  }

  /**
   * The player stood watching the lighthouse long enough (EG4). Opens its card
   * once per game.
   */
  watchedPharos(): void {
    const state = this.state;
    if (!state || !this.story.owns(state.gameId) || this.watched.has(state.gameId)) {
      return;
    }
    this.watched = new Set(this.watched).add(state.gameId);
    this.save();
    this.open('singleton');
  }

  /** Closes the card ("Keep exploring"). */
  close(): void {
    this.card.set(null);
  }

  private open(kind: CardKind): void {
    this.card.set({ kind, fresh: this.achievements.unlock(ACHIEVEMENT_OF[kind]) });
  }

  private remember(gameId: string, secret: Secret): void {
    this.memory = { ...this.memory, [gameId]: secret };
    this.save();
  }

  /** Keeps the secrets for the tab's life, so a reload (S7) or a restart (same id) finds them where they were. */
  private save(): void {
    try {
      globalThis.sessionStorage?.setItem(KEY, JSON.stringify({ secrets: this.memory, watched: [...this.watched] }));
    } catch {
      // no storage: remembered until the page reloads
    }
  }
}

interface Saved { secrets: Record<string, Secret>; watched: string[]; }

function read(): Saved {
  try {
    const saved = JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? '{}') as Partial<Saved>;
    return { secrets: saved.secrets ?? {}, watched: Array.isArray(saved.watched) ? saved.watched : [] };
  } catch {
    return { secrets: {}, watched: [] };
  }
}
