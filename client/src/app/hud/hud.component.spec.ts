import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HudComponent } from './hud.component';
import { GameStore } from '../game-store';
import { GameApiService } from '../game-api.service';
import { FakeGameApiService } from '../testing/fake-game-api.service';
import { HUD } from '../testing/fixtures';
import { HudDto } from '../models';
import { HeadingService } from '../maze-view/heading.service';
import { ViewSettingsService } from '../theme/view-settings.service';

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
    localStorage.clear(); // start every test in 2D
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

  it('turns the arrow with the camera in 3D, so up means ahead', async () => {
    TestBed.inject(ViewSettingsService).setMode('3d');
    const heading = TestBed.inject(HeadingService); // starts facing DOWN (south)
    await show({ ...HUD, bearing: 'S', bearingDegrees: 270 });
    expect(el('.arrow')!.style.transform).toBe('rotate(-90deg)'); // the exit is ahead: arrow up

    heading.fromKey('LEFT'); // now facing east, the exit is on the right
    await fixture.whenStable();
    expect(el('.arrow')!.style.transform).toBe('rotate(-360deg)'); // arrow points right
  });

  it('ignores the camera heading in 2D', async () => {
    TestBed.inject(HeadingService).fromKey('LEFT');
    await show({ ...HUD, bearing: 'S', bearingDegrees: 270 });
    expect(el('.arrow')!.style.transform).toBe('rotate(-270deg)');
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