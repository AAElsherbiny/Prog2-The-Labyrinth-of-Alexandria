import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { EventDto, MazeSummaryDto, StartGameRequest } from './models';

/**
 * What the new start pages and story mode need from the rest of the client:
 * the two lists, and a way to start a game. The pages depend on this small
 * interface, not on `GameApiService` and `GameStore` directly, so they can be
 * built and tested before they are merged, and K5 still holds: only the store
 * (behind the adapter) talks to the API.
 *
 * Pattern: Adapter. The real app provides it with a few lines over
 * `GameApiService` (lists) and `GameStore.start` (INTEGRATION.md, step 10);
 * the preview provides one over its fake engine.
 */
export interface GamePort {
  /** The mazes the server ships (`GET /mazes`). */
  mazes(): Observable<MazeSummaryDto[]>;

  /** The level ids, upper case (`GET /levels`). */
  levels(): Observable<string[]>;

  /**
   * Starts a game (`POST /games`) and puts it in the store.
   *
   * @param request name, maze, level and optional seed
   * @return emits the new game's id once, when the store holds the game; errors
   *   if the server refused (the interceptor has already shown its message)
   */
  start(request: StartGameRequest): Observable<string>;

  /**
   * Every event the server sends for the game in the store, as it arrives
   * (`GameStore.events$`). Story mode counts the lives lost from it (EG6).
   *
   * @return a stream that never completes
   */
  events(): Observable<EventDto>;
}

/** Injection token for the `GamePort` adapter. */
export const GAME_PORT = new InjectionToken<GamePort>('GamePort');
