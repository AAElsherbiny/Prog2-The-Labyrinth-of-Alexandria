import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { GameStore } from './game-store';
import { GameApiService } from './game-api.service';
import { FakeGameApiService } from './testing/fake-game-api.service';
import { HUD, MOVE, STATE } from './testing/fixtures';
import { EventDto } from './models';

describe('GameStore', () => {
  let store: GameStore;
  let api: GameApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GameApiService, useClass: FakeGameApiService }],
    });
    store = TestBed.inject(GameStore);
    api = TestBed.inject(GameApiService);   // this is the fake
  });

  it('starts with no game loaded', () => {
    expect(store.state()).toBeNull();
    expect(store.hud()).toBeNull();
  });

  it('start saves the state and HUD, then calls done with the game id', () => {
    const done = vi.fn();
    store.start({ playerName: 'Tester', mazeId: 'entrance-hall', level: 'EASY' }, done);
    expect(store.state()).toEqual(STATE);
    expect(store.hud()).toEqual(HUD);
    expect(done).toHaveBeenCalledWith('test-game');
  });

  it('move saves the new state, emits each event once in order, then refreshes the HUD', () => {
    store.state.set(STATE);
    const order: string[] = [];
    store.events$.subscribe((e: EventDto) => order.push(e.type));
    vi.spyOn(api, 'hud').mockImplementation(() => { order.push('hud'); return of(HUD); });

    store.move('RIGHT');

    expect(store.state()).toEqual(MOVE.state);
    expect(order).toEqual(['HeroMoved', 'LifeLost', 'hud']);   // events first, then the HUD
  });

  it('move sends the game id and the direction', () => {
    store.state.set(STATE);
    const spy = vi.spyOn(api, 'move');
    store.move('UP');
    expect(spy).toHaveBeenCalledWith('test-game', 'UP');
  });

  it('move does nothing when no game is loaded', () => {
    const spy = vi.spyOn(api, 'move');
    store.move('RIGHT');
    expect(spy).not.toHaveBeenCalled();
  });

  it('move does nothing when the game is WON or LOST', () => {
    const spy = vi.spyOn(api, 'move');
    store.state.set({ ...STATE, status: 'WON' });
    store.move('RIGHT');
    store.state.set({ ...STATE, status: 'LOST' });
    store.move('RIGHT');
    expect(spy).not.toHaveBeenCalled();
  });

  it('load fetches the game and its HUD', () => {
    const spy = vi.spyOn(api, 'get');
    store.load('test-game');
    expect(spy).toHaveBeenCalledWith('test-game');
    expect(store.state()).toEqual(STATE);
    expect(store.hud()).toEqual(HUD);
  });

  it('restart restarts the current game and refreshes the HUD', () => {
    store.state.set(MOVE.state);
    const spy = vi.spyOn(api, 'restart');
    store.restart();
    expect(spy).toHaveBeenCalledWith('test-game');
    expect(store.state()).toEqual(STATE);
    expect(store.hud()).toEqual(HUD);
  });

  it('restart does nothing when no game is loaded', () => {
    const spy = vi.spyOn(api, 'restart');
    store.restart();
    expect(spy).not.toHaveBeenCalled();
  });
});