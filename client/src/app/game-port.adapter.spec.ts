import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { GameApiService } from './game-api.service';
import { gamePortAdapter } from './game-port.adapter';
import { GameStore } from './game-store';
import { MAZES } from './testing/fixtures';

describe('gamePortAdapter', () => {
  const api = { mazes: vi.fn(() => of(MAZES)), levels: vi.fn(() => of(['EASY', 'HARD'])) };
  const store = { start: vi.fn() };

  function adapter() {
    TestBed.configureTestingModule({
      providers: [
        { provide: GameApiService, useValue: api },
        { provide: GameStore, useValue: store },
      ],
    });
    return TestBed.runInInjectionContext(() => gamePortAdapter());
  }

  it('reads the mazes and levels from the API', () => {
    const port = adapter();
    const mazes = vi.fn();
    const levels = vi.fn();

    port.mazes().subscribe(mazes);
    port.levels().subscribe(levels);

    expect(mazes).toHaveBeenCalledWith(MAZES);
    expect(levels).toHaveBeenCalledWith(['EASY', 'HARD']);
  });

  it('starts the game through the store and emits its id once the store holds it', () => {
    const port = adapter();
    const request = { playerName: 'Sara', mazeId: 'entrance-hall', level: 'EASY' };
    const next = vi.fn();
    const complete = vi.fn();

    port.start(request).subscribe({ next, complete });
    expect(store.start).toHaveBeenCalledWith(request, expect.any(Function));
    expect(next).not.toHaveBeenCalled(); // nothing until the server has answered

    const done = store.start.mock.calls[0][1] as (id: string) => void;
    done('g42');

    expect(next).toHaveBeenCalledExactlyOnceWith('g42');
    expect(complete).toHaveBeenCalledOnce();
  });

  it('does not start a game until someone subscribes', () => {
    store.start.mockClear();
    adapter().start({ playerName: 'Sara', mazeId: 'entrance-hall', level: 'EASY' });
    expect(store.start).not.toHaveBeenCalled();
  });
});
