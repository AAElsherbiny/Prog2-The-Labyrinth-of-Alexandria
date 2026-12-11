import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ErrorService } from '../error.service';
import { FullscreenService } from '../fullscreen/fullscreen.service';
import { GAME_PORT, GamePort } from '../game-port';
import { GameStore } from '../game-store';
import { HeadingService } from '../maze-view/heading.service';
import { BOARD_RENDERER_FACTORY } from '../maze-view/maze-view.component';
import { EventDto, GameStateDto, HudDto } from '../models';
import { BoardRenderer } from '../render/board-renderer';
import { ViewSettingsService } from '../theme/view-settings.service';
import { HUD, STATE } from '../testing/fixtures';
import { GamePageComponent } from './game-page.component';
import { NEVER, Subject, of } from 'rxjs';
import { vi } from 'vitest';

describe('GamePageComponent', () => {
  let fixture: ComponentFixture<GamePageComponent>;
  let page: HTMLElement;
  let errors: ErrorService;

  // A stand-in for the store: real signals, spy methods. The real store is A's work.
  const state = signal<GameStateDto | null>(null);
  const hud = signal<HudDto | null>(null);
  const store = { state, hud, events$: new Subject<EventDto>(), move: vi.fn(), load: vi.fn(), restart: vi.fn() };
  const router = { navigate: vi.fn() };
  // jsdom has no full screen: a stand-in that the tests drive by hand.
  const fullscreen = {
    supported: true, active: signal(false), left$: new Subject<void>(),
    toggle: vi.fn(), enter: vi.fn(), exit: vi.fn(),
  };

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

  // jsdom has no canvas or WebGL, so the maze view gets a renderer that draws nothing.
  const renderer: BoardRenderer = {
    mount: async () => undefined,
    update: () => undefined,
    setHeading: () => undefined,
    resize: () => undefined,
    destroy: () => undefined,
  };
  const createRenderer = vi.fn(async () => renderer);

  const port: GamePort = { mazes: () => of([]), levels: () => of([]), start: () => of('next'), events: () => NEVER };

  /** Creates the page. `routeId` is the :id in the URL (null = no id). */
  async function create(routeId: string | null = 'abc') {
    await TestBed.configureTestingModule({
      imports: [GamePageComponent],
      providers: [
        { provide: GameStore, useValue: store },
        { provide: Router, useValue: router },
        { provide: BOARD_RENDERER_FACTORY, useValue: createRenderer },
        // The end panel can start a story's next chapter; these tests never do
        { provide: GAME_PORT, useValue: port },
        { provide: FullscreenService, useValue: fullscreen },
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
    globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
    localStorage.clear(); // the view choice is remembered between tests otherwise
    createRenderer.mockClear();
    state.set(STATE);
    hud.set(HUD);
    store.move.mockReset();
    store.load.mockReset();
    store.restart.mockReset();
    router.navigate.mockReset();
    fullscreen.active.set(false);
    fullscreen.toggle.mockReset();
    fullscreen.exit.mockReset();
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

  describe('3D view', () => {
    beforeEach(async () => {
      await create();
      TestBed.inject(ViewSettingsService).setMode('3d');
      fixture.detectChanges();
      await fixture.whenStable();
    });

    // The fixture's entrance is open downward, so the camera starts facing DOWN (south).
    const heading = () => TestBed.inject(HeadingService).heading();

    it.each(['ArrowLeft', 'ArrowRight', 'a', 'd'])('%s only turns the view and sends no move', (key) => {
      press(key);
      expect(store.move).not.toHaveBeenCalled();
      expect(heading()).not.toBe('DOWN');
    });

    it.each(['.left', '.right'])('the %s arrow button only turns the view', (selector) => {
      button(selector).click();
      expect(store.move).not.toHaveBeenCalled();
      expect(heading()).not.toBe('DOWN');
    });

    it('UP sends the direction the camera faces', () => {
      press('ArrowLeft'); // facing south, your left is east
      press('ArrowUp');
      expect(store.move).toHaveBeenCalledExactlyOnceWith('RIGHT');
    });

    it('the up arrow button does the same', () => {
      button('.left').click();
      button('.up').click();
      expect(store.move).toHaveBeenCalledExactlyOnceWith('RIGHT');
    });

    it('DOWN steps back without turning', () => {
      press('ArrowDown');
      expect(store.move).toHaveBeenCalledExactlyOnceWith('UP');
      expect(heading()).toBe('DOWN');
    });

    it('keys are map directions again after switching back to 2D', () => {
      press('ArrowLeft');
      TestBed.inject(ViewSettingsService).setMode('2d');
      press('ArrowLeft');
      expect(store.move).toHaveBeenCalledExactlyOnceWith('LEFT');
    });

    it('asks for a 3D renderer', () => {
      expect(createRenderer).toHaveBeenLastCalledWith('3d', expect.anything(), expect.anything());
    });

    it('goes back to 2D when the maze view reports that 3D cannot start', async () => {
      const failing = { ...renderer, mount: async () => Promise.reject(new Error('no WebGL')) };
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const settings = TestBed.inject(ViewSettingsService);
      settings.setMode('2d');
      fixture.detectChanges();
      await fixture.whenStable();
      createRenderer.mockImplementationOnce(async () => failing);

      settings.setMode('3d');
      fixture.detectChanges();

      await vi.waitFor(() => expect(settings.mode()).toBe('2d'));
      log.mockRestore();
    });
  });

  describe('what is on the page', () => {
    it('draws the maze view, the view toggle and the HUD when a game is loaded', async () => {
      await create();
      expect(page.querySelector('app-maze-view')).not.toBeNull();
      expect(page.querySelector('app-view-toggle')).not.toBeNull();
      expect(page.querySelector('app-hud')).not.toBeNull();
    });

    it('shows a loading message and no maze before the state arrives', async () => {
      state.set(null);
      hud.set(null);
      await create();
      expect(page.querySelector('app-maze-view')).toBeNull();
      expect(page.textContent).toContain('Loading');
    });

    it('hides the old error when the player makes a new move', async () => {
      await create();
      errors.show('old error');
      press('d');
      expect(errors.message()).toBeNull();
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

  describe('end panel', () => {
    /** The buttons of the finish panel, in order. */
    const endButtons = () => page.querySelectorAll<HTMLButtonElement>('app-finish-panel .actions button');

    it('is hidden while the game is running', async () => {
      await create();
      expect(page.querySelector('app-finish-panel')).toBeNull();
    });

    it('lies over the maze, inside the stage', async () => {
      state.set(WON);
      await create();
      expect(page.querySelector('.stage app-finish-panel')).not.toBeNull();
    });

    it('says "You escaped!" and shows the score for a WON game', async () => {
      state.set(WON);
      await create();
      expect(page.querySelector('app-finish-panel h2')?.textContent).toContain('You escaped!');
      const values = [...page.querySelectorAll('app-finish-panel .stats .value')].map((v) => v.textContent?.trim());
      expect(values.slice(0, 3)).toEqual(['2', '1', '30']); // gems, lives left, turns
    });

    it('says "Game over" for a LOST game', async () => {
      state.set(LOST);
      await create();
      expect(page.querySelector('app-finish-panel h2')?.textContent).toContain('Game over');
    });

    it('Restart calls store.restart()', async () => {
      state.set(WON);
      await create();
      endButtons()[0].click();
      expect(store.restart).toHaveBeenCalledOnce();
    });

    it('New maze goes to "choose a maze"', async () => {
      state.set(LOST);
      await create();
      endButtons()[1].click();
      expect(router.navigate).toHaveBeenCalledWith(['/play']);
    });

    it('keeps accepting moves after the end, so the server can answer 409', async () => {
      state.set(WON);
      await create();
      press('d');
      expect(store.move).toHaveBeenCalledWith('RIGHT');
    });
  });

  describe('pause menu (S13)', () => {
    const menu = () => page.querySelector('app-pause-menu');
    const menuButtons = () => page.querySelectorAll<HTMLButtonElement>('app-pause-menu .actions button');

    it('opens with Escape while the game runs, over the maze, with Resume, Restart and Main menu', async () => {
      await create();
      const e = press('Escape');
      expect(e.defaultPrevented).toBe(true);
      expect(page.querySelector('.stage app-pause-menu')).not.toBeNull();
      expect([...menuButtons()].map((b) => b.textContent?.trim())).toEqual(['Resume', 'Restart', 'Main menu']);
    });

    it('sends no move while open, from the keys or the on-screen arrows', async () => {
      await create();
      press('Escape');
      press('d');
      button('.pad .right').click();
      expect(store.move).not.toHaveBeenCalled();
    });

    it('Resume closes it and moves work again', async () => {
      await create();
      press('Escape');
      menuButtons()[0].click();
      fixture.detectChanges();
      expect(menu()).toBeNull();
      press('d');
      expect(store.move).toHaveBeenCalledWith('RIGHT');
    });

    it('Escape again closes it', async () => {
      await create();
      press('Escape');
      press('Escape');
      expect(menu()).toBeNull();
    });

    it('Restart closes it and restarts the game through the store', async () => {
      await create();
      press('Escape');
      menuButtons()[1].click();
      fixture.detectChanges();
      expect(store.restart).toHaveBeenCalledOnce();
      expect(menu()).toBeNull();
    });

    it('Main menu goes to the start page', async () => {
      await create();
      press('Escape');
      menuButtons()[2].click();
      expect(router.navigate).toHaveBeenCalledWith(['/']);
      expect(fullscreen.exit).toHaveBeenCalled();
    });

    it('does not open once the game is over (the end panel is showing)', async () => {
      state.set(WON);
      await create();
      press('Escape');
      expect(menu()).toBeNull();
    });
  });

  describe('full screen (S14)', () => {
    const toolbarButton = () => page.querySelector<HTMLButtonElement>('.toolbar app-fullscreen-button button')!;

    it('the toolbar button puts the whole game page in full screen', async () => {
      await create();
      expect(toolbarButton().textContent).toContain('Full screen');
      toolbarButton().click();
      expect(fullscreen.toggle).toHaveBeenCalledWith(fixture.nativeElement);
    });

    it('in full screen the button offers to leave it, and the page grows to fill the screen', async () => {
      await create();
      fullscreen.active.set(true);
      fixture.detectChanges();
      expect(toolbarButton().textContent).toContain('Exit full screen');
      expect(page.classList).toContain('fullscreen');
    });

    it('leaving full screen with Escape (which the browser keeps) opens the pause menu', async () => {
      await create();
      fullscreen.left$.next();
      fixture.detectChanges();
      expect(page.querySelector('app-pause-menu')).not.toBeNull();
    });

    it('does not pause when the browser leaves full screen after the game is over', async () => {
      state.set(LOST);
      await create();
      fullscreen.left$.next();
      fixture.detectChanges();
      expect(page.querySelector('app-pause-menu')).toBeNull();
    });
  });
});
