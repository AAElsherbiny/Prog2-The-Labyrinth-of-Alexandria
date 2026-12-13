import { Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { GameApiService } from './game-api.service';
import { Direction, EventDto, GameStateDto, HudDto, StartGameRequest } from './models';

/**
 * The client's single source of truth for the current game.
 * Components read its signals; only this class talks to GameApiService.
 * Holds no game rules: every value comes from the server.
 */
@Injectable({ providedIn: 'root' }) //tells Angular to create one GameStore(singleton) for the whole app and give that same instance to anyone who asks for it.
export class GameStore {
  private api = inject(GameApiService); // injects the GameApiService singleton into this class, so we can call its methods to talk to the server.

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
    this.api.start(request).subscribe(state => {
      this.state.set(state);              // puts the server's answer into yhe signal.
      this.refreshHud(state.gameId);
      done?.(state.gameId);              // lets the start screen navigate to /game/:id
    });
  }

  /**
   * Sends one move for the current game.
   * @param direction the direction the player pressed
   */
  move(direction: Direction): void {
    const current = this.state();
    if (!current || current.status !== 'RUNNING') return;   // avoids a useless request; NOT a rule
    this.api.move(current.gameId, direction).subscribe(result => {
      this.state.set(result.state);
      result.events.forEach(e => this.events$.next(e));    // the server returns {state, events}. for each event, in order, we push it into the events$ Subject, so any component that subscribed to events$ will get it.
      this.refreshHud(current.gameId);                     // HUD refreshed only after the events (that's a hud fed by events, not polling).
    });
  }

  /**
   * Loads an existing game (used when the page is reloaded on /game/:id).
   * @param gameId the id from the URL
   */
  load(gameId: string): void {
    this.api.get(gameId).subscribe(state => {
      this.state.set(state);
      this.refreshHud(gameId);
    });
  }

  /** Restarts the current game with the same maze, level and seed (R9). */
  restart(): void {
    const current = this.state();
    if (!current) return;
    this.api.restart(current.gameId).subscribe(state => {   // same maze, level and seed (R9)
      this.state.set(state);
      this.refreshHud(state.gameId);
    });
  }

  /**
   * Asks the server for the HUD its HudProjector built from this turn's events.
   * @param gameId the game whose HUD to fetch
   */
  private refreshHud(gameId: string): void {
    this.api.hud(gameId).subscribe(h => this.hud.set(h));
  }
}