import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameStore } from '../game-store';
import { HudDto } from '../models';
import { HeadingService } from '../maze-view/heading.service';
import { stateFrom } from '../render/testing/state-builder';
import { ViewSettingsService } from '../theme/view-settings.service';
import { HudComponent } from './hud.component';

const HUD: HudDto = {
  lives: 3, position: { x: 4, y: 7 }, turn: 14, gemsCollected: 2, level: 'MEDIUM',
  bearing: 'NE', bearingDegrees: 45, status: 'RUNNING',
};

describe('HudComponent', () => {
  let fixture: ComponentFixture<HudComponent>;
  let el: HTMLElement;
  const show = (hud: Partial<HudDto>) => {
    fixture.componentRef.setInput('hud', { ...HUD, ...hud });
    fixture.detectChanges();
  };
  const text = (sel: string) => el.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers(); // also fakes requestAnimationFrame; advance() runs it
    fixture = TestBed.createComponent(HudComponent);
    el = fixture.nativeElement;
    show({});
  });

  afterEach(() => vi.useRealTimers());

  /** Lets the HUD's animation frame and timers run, then redraws. */
  const advance = (ms: number) => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };

  it('shows level, turn, position and gems from the HudDto (spec 2.4)', () => {
    expect(text('.level')).toBe('Medium');
    expect(text('.turn')).toContain('14');
    expect(text('.turn')).toContain('4, 7');
    expect(el.querySelector('.turn')?.getAttribute('aria-label')).toBe('Medium level, turn 14, position 4, 7');
    expect(text('.gems')).toBe('2');
  });

  it('draws one full heart per life, with at least three slots', () => {
    show({ lives: 1 });
    expect(el.querySelectorAll('.heart').length).toBe(3);
    expect(el.querySelectorAll('.heart:not(.empty)').length).toBe(1);
    show({ lives: 5 });
    expect(el.querySelectorAll('.heart').length).toBe(5);
    expect(el.querySelectorAll('.heart.empty').length).toBe(0);
  });

  it('points the needle at the exit with north up in 2D', () => {
    const needle = el.querySelector<SVGGElement>('.needle');
    expect(needle?.style.transform).toBe('rotate(45deg)'); // 90 - 45: up-right
    expect(el.querySelector('app-compass')?.getAttribute('aria-label')).toContain('north-east');
  });

  it('turns the compass with the camera in 3D', () => {
    TestBed.inject(ViewSettingsService).setMode('3d');
    const heading = TestBed.inject(HeadingService);
    heading.follow(stateFrom(['###', '#S.', '###'], { x: 1, y: 1 }, 3, { gameId: 'x' })); // faces east
    fixture.detectChanges();
    expect(el.querySelector<SVGGElement>('.rose')?.style.transform).toBe('rotate(-90deg)'); // short way round
    expect(el.querySelector<SVGGElement>('.needle')?.style.transform).toBe('rotate(-45deg)'); // 0 - 45
  });

  it('shows the exit glow instead of the needle on an exit', () => {
    show({ bearing: null, bearingDegrees: 0 });
    expect(el.querySelector('.needle')).toBeNull();
    expect(el.querySelector('.exit-glow')).not.toBeNull();
  });

  it('flashes and announces on LifeLost, then calms down', () => {
    TestBed.inject(GameStore).events$.next({ type: 'LifeLost', turn: 15, details: { livesRemaining: 2 } });
    advance(20);
    expect(el.querySelector('.lives')?.classList).toContain('hit');
    expect(el.querySelector('.hit-flash')?.classList).toContain('on');
    expect(text('.sr-only')).toBe('Life lost. 2 left.');
    advance(1000);
    expect(el.querySelector('.lives')?.classList).not.toContain('hit');
  });

  it('glows the gem plaque on GemCollected', () => {
    TestBed.inject(GameStore).events$.next({ type: 'GemCollected', turn: 15, details: {} });
    advance(20);
    expect(el.querySelector('.gems')?.classList).toContain('gained');
    expect(text('.sr-only')).toBe('Emerald collected.');
  });

  it('ignores other events', () => {
    TestBed.inject(GameStore).events$.next({ type: 'HeroMoved', turn: 15, details: {} });
    advance(20);
    expect(el.querySelector('.lives')?.classList).not.toContain('hit');
    expect(text('.sr-only')).toBe('');
  });
});
