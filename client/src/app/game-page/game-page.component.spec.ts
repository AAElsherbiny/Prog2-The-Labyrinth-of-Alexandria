import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ErrorService } from '../error.service';
import { GameStore } from '../game-store';
import { EventDto, GameStateDto, HudDto } from '../models';
import { HUD, STATE } from '../testing/fixtures';
import { GamePageComponent } from './game-page.component';
import { Subject } from 'rxjs';

describe('GamePageComponent', () => {
  let fixture: ComponentFixture<GamePageComponent>;
  let page: HTMLElement;
  let errors: ErrorService;

  // A stand-in for the store: real signals, spy methods. The real store is A's work.
  const state = signal<GameStateDto | null>(null);
  const hud = signal<HudDto | null>(null);
  const store = { state, hud, events$: new Subject<EventDto>(), move: vi.fn(), load: vi.fn(), restart: vi.fn() };
  const router = { navigate: vi.fn() };

  const WON: GameStateDto = {
    ...STATE,
    status: 'WON',
    score: { gemsCollected: 2, turns: 30, livesRemaining: 1, elapsedSeconds: 75 },
  };
  const LOST: GameStateDto = {
    ...STATE,
    status: 'LOST',
    score: { gemsCollected: 0, turns: 12, livesRemaining: 0, elapsedSeconds: 20 },
  };

  /** Creates the page. `routeId` is the :id in the URL (null = no id). */
  async function create(routeId: string | null = 'abc') {
    await TestBed.configureTestingModule({
      imports: [GamePageComponent],
      providers: [
        { provide: GameStore, useValue: store },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(routeId ? { id: routeId } : {}) } },
        },
      ],
    }).compileComponents();
    errors = TestBed.inject(ErrorService);
    fixture = TestBed.createComponent(GamePageComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  }

  /** Presses a key on the window and returns the event, so tests can check preventDefault. */
  function press(key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
    window.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  const button = (selector: string) => page.querySelector<HTMLButtonElement>(selector)!;

  beforeEach(() => {
    state.set(STATE);
    hud.set(HUD);
    store.move.mockReset();
    store.load.mockReset();
    store.restart.mockReset();
    router.navigate.mockReset();
  });

  describe('keyboard', () => {
    beforeEach(async () => create());

    it.each([
      ['ArrowUp', 'UP'],
      ['ArrowDown', 'DOWN'],
      ['ArrowLeft', 'LEFT'],
      ['ArrowRight', 'RIGHT'],
      ['w', 'UP'],
      ['s', 'DOWN'],
      ['a', 'LEFT'],
      ['d', 'RIGHT'],
    ])('%s calls store.move(%s)', (key, direction) => {
      press(key);
      expect(store.move).toHaveBeenCalledExactlyOnceWith(direction);
    });

    it('accepts a capital letter (Caps Lock)', () => {
      press('D');
      expect(store.move).toHaveBeenCalledWith('RIGHT');
    });

    it('does nothing for an unrelated key and lets the browser handle it', () => {
      const event = press('x');
      expect(store.move).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });

    it('stops the arrow keys from scrolling the page', () => {
      expect(press('ArrowDown').defaultPrevented).toBe(true);
    });

    it('leaves browser shortcuts such as Ctrl+D alone', () => {
      const event = press('d', { ctrlKey: true });
      expect(store.move).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });

    it('ignores a held-down key repeating', () => {
      press('d', { repeat: true });
      expect(store.move).not.toHaveBeenCalled();
    });
  });

  describe('on-screen arrows', () => {
    beforeEach(async () => create());

    it.each([
      ['.up', 'UP'],
      ['.down', 'DOWN'],
      ['.left', 'LEFT'],
      ['.right', 'RIGHT'],
    ])('%s calls store.move(%s)', (selector, direction) => {
      button(selector).click();
      expect(store.move).toHaveBeenCalledExactlyOnceWith(direction);
    });
  });

  describe('what is on the page', () => {
    it('draws the board and the HUD when a game is loaded', async () => {
      await create();
      expect(page.querySelector('app-maze-board')).not.toBeNull();
      expect(page.querySelector('app-hud')).not.toBeNull();
    });

    it('shows a loading message and no board before the state arrives', async () => {
      state.set(null);
      hud.set(null);
      await create();
      expect(page.querySelector('app-maze-board')).toBeNull();
      expect(page.textContent).toContain('Loading');
    });

    it('shows the server error message in a banner', async () => {
      await create();
      errors.show('You cannot move into a wall');
      fixture.detectChanges();
      expect(page.querySelector('.error-banner')?.textContent).toContain('You cannot move into a wall');
    });

    it('hides the old error when the player makes a new move', async () => {
      await create();
      errors.show('old error');
      press('d');
      expect(errors.message()).toBeNull();
      expect(page.querySelector('.error-banner')).toBeNull();
    });
  });

  describe('reloading on /game/:id', () => {
    it('loads the game from the URL id when nothing is in memory', async () => {
      state.set(null);
      await create('abc');
      expect(store.load).toHaveBeenCalledExactlyOnceWith('abc');
    });

    it('does not reload a game that is already in memory', async () => {
      await create('abc');
      expect(store.load).not.toHaveBeenCalled();
    });

    it('does not try to load when the URL has no id', async () => {
      state.set(null);
      await create(null);
      expect(store.load).not.toHaveBeenCalled();
    });
  });

  describe('end screen', () => {
    it('is hidden while the game is running', async () => {
      await create();
      expect(page.querySelector('.end')).toBeNull();
    });

    it('says "You escaped!" and shows the score for a WON game', async () => {
      state.set(WON);
      await create();
      expect(page.querySelector('.end h2')?.textContent).toContain('You escaped!');
      expect(page.querySelector('.score')?.textContent).toMatch(/Gems 2.*Turns 30.*75 s/);
    });

    it('says "Game over" and shows the score for a LOST game', async () => {
      state.set(LOST);
      await create();
      expect(page.querySelector('.end h2')?.textContent).toContain('Game over');
      expect(page.querySelector('.score')?.textContent).toMatch(/Gems 0.*Turns 12.*20 s/);
    });

    it('Restart calls store.restart()', async () => {
      state.set(WON);
      await create();
      page.querySelectorAll<HTMLButtonElement>('.end-actions button')[0].click();
      expect(store.restart).toHaveBeenCalledOnce();
    });

    it('New game goes back to the start screen', async () => {
      state.set(LOST);
      await create();
      page.querySelectorAll<HTMLButtonElement>('.end-actions button')[1].click();
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('keeps accepting moves after the end, so the server can answer 409', async () => {
      state.set(WON);
      await create();
      press('d');
      expect(store.move).toHaveBeenCalledWith('RIGHT');
    });
  });
});
