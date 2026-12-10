import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { IntroService } from './intro.service';

describe('IntroService (TH13)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('plays on the first visit only', () => {
    const intro = TestBed.inject(IntroService);
    expect(intro.playing()).toBe(true);
    intro.done();
    expect(intro.playing()).toBe(false);
    TestBed.resetTestingModule();
    expect(TestBed.inject(IntroService).playing()).toBe(false);
  });

  it('can be watched again', () => {
    const intro = TestBed.inject(IntroService);
    intro.done();
    intro.replay();
    expect(intro.playing()).toBe(true);
  });
});
