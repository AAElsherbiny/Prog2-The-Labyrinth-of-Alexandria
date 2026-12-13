import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ViewSettingsService } from './view-settings.service';

describe('ViewSettingsService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  const create = () => TestBed.inject(ViewSettingsService);

  it('starts in 2D with the catacombs', () => {
    const s = create();
    expect(s.mode()).toBe('2d');
    expect(s.theme().id).toBe('catacombs');
  });

  it('remembers the view across a reload', () => {
    create().setMode('3d');
    TestBed.resetTestingModule();
    expect(create().mode()).toBe('3d');
  });

  it('ignores a stored value it does not know', () => {
    localStorage.setItem('labyrinth.viewMode', 'vr');
    localStorage.setItem('labyrinth.theme', 'atlantis');
    const s = create();
    expect(s.mode()).toBe('2d');
    expect(s.theme().id).toBe('catacombs');
  });

  it('still works when the browser refuses storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const s = create();
    s.setMode('3d');
    expect(s.mode()).toBe('3d');
  });

  it('rejects an unknown theme id', () => {
    expect(() => create().setTheme('atlantis' as never)).toThrowError(/Unknown theme/);
  });
});
