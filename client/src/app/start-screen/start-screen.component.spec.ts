import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { ErrorService } from '../error.service';
import { GameApiService } from '../game-api.service';
import { GameStore } from '../game-store';
import { MazeSummaryDto } from '../models';
import { FakeGameApiService } from '../testing/fake-game-api.service';
import { MAZES } from '../testing/fixtures';
import { StartScreenComponent } from './start-screen.component';

describe('StartScreenComponent', () => {
  let fixture: ComponentFixture<StartScreenComponent>;
  let page: HTMLElement;
  // Stand-ins: the real store is still being written, and we only care what the screen asks of it.
  const store = { start: vi.fn() };
  const router = { navigate: vi.fn() };

  /** Types into an <input> the way a user would, so the (input) handler runs. */
  function type(name: string, value: string) {
    const input = page.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** Picks an option in a <select>, so the (change) handler runs. */
  function choose(name: string, value: string) {
    const select = page.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  const startButton = () => page.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  function fillForm() {
    type('playerName', 'Sara');
    choose('maze', 'entrance-hall');
    choose('level', 'HARD');
  }

  beforeEach(async () => {
    store.start.mockReset();
    router.navigate.mockReset();

    await TestBed.configureTestingModule({
      imports: [StartScreenComponent],
      providers: [
        { provide: GameApiService, useClass: FakeGameApiService },
        { provide: GameStore, useValue: store },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StartScreenComponent);
    page = fixture.nativeElement;
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('fills the maze dropdown from api.mazes()', () => {
    const options = [...page.querySelectorAll('select[name="maze"] option')].map((o) => o.getAttribute('value'));
    expect(options).toEqual(['', 'entrance-hall', 'kom-el-shoqafa']);
  });

  it('fills the level dropdown from api.levels()', () => {
    const options = [...page.querySelectorAll('select[name="level"] option')].map((o) => o.getAttribute('value'));
    expect(options).toEqual(['', 'EASY', 'MEDIUM', 'HARD']);
  });

  it('keeps the Start button disabled until name, maze and level are filled', () => {
    expect(startButton().disabled).toBe(true);

    type('playerName', 'Sara');
    expect(startButton().disabled).toBe(true);

    choose('maze', 'entrance-hall');
    expect(startButton().disabled).toBe(true);

    choose('level', 'HARD');
    expect(startButton().disabled).toBe(false);
  });

  it('does not accept a name made only of spaces', () => {
    type('playerName', '   ');
    choose('maze', 'entrance-hall');
    choose('level', 'HARD');
    expect(startButton().disabled).toBe(true);
  });

  it('calls store.start with the form values and leaves the seed out when blank', () => {
    fillForm();
    startButton().click();

    expect(store.start).toHaveBeenCalledTimes(1);
    expect(store.start.mock.calls[0][0]).toEqual({
      playerName: 'Sara',
      mazeId: 'entrance-hall',
      level: 'HARD',
    });
  });

  it('sends the seed as a number when one is typed', () => {
    fillForm();
    type('seed', '42');
    startButton().click();

    expect(store.start.mock.calls[0][0]).toEqual({
      playerName: 'Sara',
      mazeId: 'entrance-hall',
      level: 'HARD',
      seed: 42,
    });
  });

  it('disables Start when the seed is not a whole number', () => {
    fillForm();
    type('seed', 'abc');

    expect(startButton().disabled).toBe(true);
  });

  it('opens /game/:id once the store reports the new game id', () => {
    fillForm();
    startButton().click();

    const done = store.start.mock.calls[0][1] as (id: string) => void;
    expect(router.navigate).not.toHaveBeenCalled(); // not before the server answers
    done('abc');
    expect(router.navigate).toHaveBeenCalledWith(['/game', 'abc']);
  });

  it('does not call the store when the form is incomplete', () => {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(store.start).not.toHaveBeenCalled();
  });

  it('offers the 2D/3D choice without submitting the form', () => {
    fillForm();
    const buttons = page.querySelectorAll<HTMLButtonElement>('app-view-toggle button');
    expect(buttons.length).toBe(2);

    buttons[1].click();
    fixture.detectChanges();

    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    expect(store.start).not.toHaveBeenCalled();
    buttons[0].click(); // leave the remembered choice as it was
  });
});

describe('StartScreenComponent loading and error messages', () => {
  const message = (page: HTMLElement) => page.querySelector('.status-message')?.textContent ?? '';

  /** Creates the screen with an API whose two answers the test controls. */
  async function create(api: { mazes: () => unknown; levels: () => unknown }) {
    await TestBed.configureTestingModule({
      imports: [StartScreenComponent],
      providers: [
        { provide: GameApiService, useValue: api },
        { provide: GameStore, useValue: { start: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StartScreenComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('shows a loading message until both lists arrive, then hides it', async () => {
    const mazes$ = new Subject<MazeSummaryDto[]>();
    const levels$ = new Subject<string[]>();
    const fixture = await create({ mazes: () => mazes$, levels: () => levels$ });
    const page: HTMLElement = fixture.nativeElement;

    expect(message(page)).toContain('Loading');

    mazes$.next(MAZES);
    mazes$.complete();
    fixture.detectChanges();
    expect(message(page)).toContain('Loading'); // still waiting for the levels

    levels$.next(['EASY']);
    levels$.complete();
    fixture.detectChanges();
    expect(page.querySelector('.status-message')).toBeNull();
  });

  it('shows an error message when a list cannot be loaded', async () => {
    const fixture = await create({
      mazes: () => throwError(() => new Error('down')),
      levels: () => new Subject<string[]>(),
    });
    const page: HTMLElement = fixture.nativeElement;

    expect(TestBed.inject(ErrorService).message()).toContain('Could not load');
    expect(page.querySelector('.error-message button')).not.toBeNull();
  });

  it('keeps Start disabled while the lists are not loaded', async () => {
    const fixture = await create({
      mazes: () => throwError(() => new Error('down')),
      levels: () => new Subject<string[]>(),
    });
    const button = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('"Try again" loads the lists again and clears the error', async () => {
    let fail = true;
    const fixture = await create({
      mazes: () => (fail ? throwError(() => new Error('down')) : new Subject<MazeSummaryDto[]>().pipe()),
      levels: () => new Subject<string[]>(),
    });
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.error-message')).not.toBeNull();

    fail = false; // the server is back, but the answer has not arrived yet
    page.querySelector<HTMLButtonElement>('.error-message button')!.click();
    fixture.detectChanges();

    expect(message(page)).toContain('Loading');
    expect(page.querySelector('.error-message')).toBeNull();
  });
});
