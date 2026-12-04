import { TestBed } from '@angular/core/testing';
import { GameStore } from './game-store';
import { GameApiService } from './game-api.service';
import { FakeGameApiService } from './testing/fake-game-api.service';

describe('GameStore', () => {
  let store: GameStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GameApiService, useClass: FakeGameApiService }],
    });
    store = TestBed.inject(GameStore);
  });

  it('starts with no game loaded', () => {
    expect(store.state()).toBeNull();
    expect(store.hud()).toBeNull();
  });
});