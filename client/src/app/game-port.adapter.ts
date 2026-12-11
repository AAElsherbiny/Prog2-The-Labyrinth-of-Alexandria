import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GameApiService } from './game-api.service';
import { GamePort } from './game-port';
import { GameStore } from './game-store';

/**
 * The real GamePort (GP1): the only place where the new pages meet our services.
 * The lists come straight from GameApiService; starting a game goes through GameStore.start,
 * so the store still holds the game and K5 holds (only the store starts games).
 *
 * Must be called in an injection context (app.config.ts uses it as a useFactory).
 *
 * Known gap: GameStore.start reports success only. When the server refuses a start (400), the
 * interceptor shows its message but the observable returned by start() never emits or errors.
 *
 * @returns the adapter over GameApiService and GameStore
 */
export function gamePortAdapter(): GamePort {
  const api = inject(GameApiService);
  const store = inject(GameStore);
  return {
    mazes: () => api.mazes(),
    levels: () => api.levels(),
    // Story mode counts the lives lost from these (EG6)
    events: () => store.events$,
    start: (request) =>
      new Observable<string>((out) => {
        // The store calls back once it holds the new game, with that game's id.
        store.start(request, (id) => {
          out.next(id);
          out.complete();
        });
      }),
  };
}
