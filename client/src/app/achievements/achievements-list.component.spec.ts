import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AchievementService } from './achievement.service';
import { AchievementsListComponent } from './achievements-list.component';

describe('AchievementsListComponent (EG5)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  const render = () => {
    const fixture = TestBed.createComponent(AchievementsListComponent);
    fixture.detectChanges();
    return fixture;
  };
  const buttons = (el: HTMLElement) => [...el.querySelectorAll<HTMLButtonElement>('.reset button')];

  it('lists all six, lit when unlocked, with a hint when locked', () => {
    TestBed.inject(AchievementService).unlock('knowledge');
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelectorAll('li').length).toBe(6);
    expect(el.querySelectorAll('li.on').length).toBe(1);
  });

  it('has no reset link while nothing is unlocked', () => {
    expect(buttons(render().nativeElement).length).toBe(0);
  });

  it('asks before resetting, and can be cancelled', () => {
    const a = TestBed.inject(AchievementService);
    a.unlock('knowledge');
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    buttons(el)[0].click(); // "Reset achievements"
    fixture.detectChanges();
    expect(el.querySelector('.reset')!.textContent).toContain('Lock all 1 again?');
    buttons(el)[1].click(); // Cancel
    fixture.detectChanges();
    expect(a.count()).toBe(1);
    buttons(el)[0].click();
    fixture.detectChanges();
    buttons(el)[0].click(); // Reset
    fixture.detectChanges();
    expect(a.count()).toBe(0);
    expect(el.querySelectorAll('li.on').length).toBe(0);
  });
});
