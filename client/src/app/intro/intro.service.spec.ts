import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { IntroService } from './intro.service';

describe('IntroService (TH13)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('shows once per tab (sessionStorage), not again after it was seen', () => {
    const intro = TestBed.inject(IntroService);
    expect(intro.playing()).toBe(true);
    intro.done();
    expect(intro.playing()).toBe(false);
    TestBed.resetTestingModule();
    expect(TestBed.inject(IntroService).playing()).toBe(false);
  });

  it('ignores the old first-visit-only flag in localStorage', () => {
    localStorage.setItem('labyrinth.introSeen', '1');
    expect(TestBed.inject(IntroService).playing()).toBe(true);
    localStorage.clear();
  });

  it('can be watched again', () => {
    const intro = TestBed.inject(IntroService);
    intro.done();
    intro.replay();
    expect(intro.playing()).toBe(true);
  });
});
