import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HudComponent } from './hud.component';
import { HUD } from '../testing/fixtures';
import { HudDto } from '../models';

describe('HudComponent', () => {
  let fixture: ComponentFixture<HudComponent>;

  /** All the text the HUD currently shows. */
  const text = (): string => fixture.nativeElement.textContent;

  /** Gives the component a new HUD and waits until Angular has redrawn it. */
  async function show(hud: HudDto): Promise<void> {
    fixture.componentRef.setInput('hud', hud);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HudComponent] }).compileComponents();
    fixture = TestBed.createComponent(HudComponent);
    await show(HUD);
  });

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
    expect(text()).toContain('Exit: SE');
  });

  it('shows "On the exit" when the server sends no bearing', async () => {
    await show({ ...HUD, bearing: null, bearingDegrees: 0 });
    expect(text()).toContain('On the exit');
  });

  it('redraws when a new HUD arrives', async () => {
    await show({ ...HUD, lives: 2, turn: 5 });
    expect(fixture.nativeElement.querySelectorAll('.hearts span').length).toBe(2);
    expect(text()).toContain('Turn 5');
  });
});