import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HudComponent } from './hud.component';
import { HUD } from '../testing/fixtures';

describe('HudComponent', () => {
  let fixture: ComponentFixture<HudComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HudComponent] }).compileComponents();
    fixture = TestBed.createComponent(HudComponent);
    fixture.componentRef.setInput('hud', HUD); // the required input, before the first draw
    await fixture.whenStable();                // let Angular draw
  });

  it('creates with a fixture HUD', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});