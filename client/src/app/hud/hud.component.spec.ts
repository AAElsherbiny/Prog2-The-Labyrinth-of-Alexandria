import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HudComponent } from './hud.component';
import { GameStore } from '../game-store';
import { GameApiService } from '../game-api.service';
import { FakeGameApiService } from '../testing/fake-game-api.service';
import { HUD } from '../testing/fixtures';
import { HudDto } from '../models';

describe('HudComponent', () => {
  let fixture: ComponentFixture<HudComponent>;
  let store: GameStore;

  const text = (): string => fixture.nativeElement.textContent;
  const el = (selector: string): HTMLElement | null => fixture.nativeElement.querySelector(selector);

  async function show(hud: HudDto): Promise<void> {
    fixture.componentRef.setInput('hud', hud);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HudComponent],
      providers: [{ provide: GameApiService, useClass: FakeGameApiService }], // no real HTTP
    }).compileComponents();
    store = TestBed.inject(GameStore);
    fixture = TestBed.createComponent(HudComponent);
    await show(HUD);
  });

  // --- Step 2 tests (unchanged) ---
  it('draws one heart per life', () => {
    expect(fixture.nativeElement.querySelectorAll('.hearts span').length).toBe(3);
  });

  it('shows position, turn, gems and level from the HUD', () => {
    expect(text()).toContain('Position (1, 1)');
    expect(text()).toContain('Turn 0');
    expect(text()).toContain('Gems 0');
    expect(text()).toContain('Level EASY');
  });

  it('shows the bearing to the nearest exit', () => {
    expect(text()).toContain('SE');
  });

  it('shows "On the exit" and no arrow when the server sends no bearing', async () => {
    await show({ ...HUD, bearing: null, bearingDegrees: 0 });
    expect(text()).toContain('On the exit');
    expect(el('.arrow')).toBeNull();
  });

  it('redraws when a new HUD arrives', async () => {
    await show({ ...HUD, lives: 2, turn: 5 });
    expect(fixture.nativeElement.querySelectorAll('.hearts span').length).toBe(2);
    expect(text()).toContain('Turn 5');
  });

  // --- Step 3: compass ---
  it('rotates the arrow by minus the bearing degrees', async () => {
    await show({ ...HUD, bearing: 'N', bearingDegrees: 90 });
    expect(el('.arrow')!.style.transform).toBe('rotate(-90deg)');
  });

  // --- Step 3: heart flash (Observer) ---
  it('flashes the hearts when a LifeLost event arrives', async () => {
    store.events$.next({ type: 'LifeLost', turn: 1, details: { livesRemaining: 2 } });
    await fixture.whenStable();
    expect(el('.hearts')!.classList).toContain('flash');
  });

  it('stops flashing after 600 ms', async () => {
    store.events$.next({ type: 'LifeLost', turn: 1, details: { livesRemaining: 2 } });
    await new Promise(resolve => setTimeout(resolve, 700)); // wait a bit longer than the flash
    await fixture.whenStable();
    expect(el('.hearts')!.classList).not.toContain('flash');
  });

  it('does not flash for other events', async () => {
    store.events$.next({ type: 'GemCollected', turn: 1, details: {} });
    await fixture.whenStable();
    expect(el('.hearts')!.classList).not.toContain('flash');
  });
});