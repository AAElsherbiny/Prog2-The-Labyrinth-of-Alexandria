import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AchievementService } from './achievement.service';

describe('AchievementService (EG5)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('unlocks once and says whether it was new', () => {
    const a = TestBed.inject(AchievementService);
    expect(a.count()).toBe(0);
    expect(a.unlock('knowledge')).toBe(true);
    expect(a.unlock('knowledge')).toBe(false);
    expect(a.has('knowledge')).toBe(true);
    expect(a.count()).toBe(1);
    expect(a.total).toBe(6);
  });

  it('locks everything again on reset, saved too', () => {
    const a = TestBed.inject(AchievementService);
    a.unlock('knowledge');
    a.unlock('singleton');
    a.reset();
    expect(a.count()).toBe(0);
    expect(localStorage.getItem('labyrinth.achievements')).toBeNull();
    TestBed.resetTestingModule();
    expect(TestBed.inject(AchievementService).count()).toBe(0);
  });

  it('remembers across visits and ignores unknown ids in storage', () => {
    localStorage.setItem('labyrinth.achievements', JSON.stringify(['untouched', 'made-up']));
    const a = TestBed.inject(AchievementService);
    expect([...a.unlocked()]).toEqual(['untouched']);
  });
});
