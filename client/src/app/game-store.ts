import { Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { GameApiService } from './game-api.service';
import { Direction, EventDto, GameStateDto, HudDto, StartGameRequest } from './models';

/**
 * The client's single source of truth for the current game.
 * Components read its signals; only this class talks to GameApiService.
 * Holds no game rules: every value comes from the server.
 */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private api = inject(GameApiService);

  /** The latest game state from the server, or null before a game is loaded. */
  readonly state = signal<GameStateDto | null>(null);
  /** The latest HUD from the server, or null before a game is loaded. */
  readonly hud = signal<HudDto | null>(null);
  /** Every event of every turn, in order (client-side Observer pattern). */
  readonly events$ = new Subject<EventDto>();

  /**
   * Starts a new game on the server.
   * @param request player name, maze, level and optional seed
   * @param done called with the new game id once the server answers
   */
  start(request: StartGameRequest, done?: (id: string) => void): void {
    // TODO step 4
  }

  /**
   * Sends one move for the current game.
   * @param direction the direction the player pressed
   */
  move(direction: Direction): void {
    // TODO step 4
  }

  /**
   * Loads an existing game (used when the page is reloaded on /game/:id).
   * @param gameId the id from the URL
   */
  load(gameId: string): void {
    // TODO step 4
  }

  /** Restarts the current game with the same maze, level and seed (R9). */
  restart(): void {
    // TODO step 4
  }
}