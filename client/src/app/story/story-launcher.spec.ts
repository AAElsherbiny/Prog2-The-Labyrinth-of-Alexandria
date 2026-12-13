import { TestBed } from '@angular/core/testing';
import { NEVER, firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GAME_PORT, GamePort } from '../game-port';
import { ViewSettingsService } from '../theme/view-settings.service';
import { StoryLauncher } from './story-launcher';
import { StoryService } from './story.service';

describe('StoryLauncher (ST2)', () => {
  let port: GamePort;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
    port = {
      mazes: () => of([{ id: 'm1', name: 'One', width: 16, height: 12 }, { id: 'm2', name: 'Two', width: 16, height: 12 }]),
      levels: () => of(['EASY', 'MEDIUM', 'HARD']),
      start: vi.fn(() => of('game-7')),
      events: () => NEVER,
    };
    TestBed.configureTestingModule({ providers: [{ provide: GAME_PORT, useValue: port }] });
  });

  it('starts the current chapter in its theme and ties the game to the story', async () => {
    const story = TestBed.inject(StoryService);
    story.begin('Hypatia');
    story.attach('g1');
    story.recordWin('g1', { gemsCollected: 0, turns: 9, livesRemaining: 3, elapsedSeconds: 30 });
    story.advance(); // chapter 2
    const id = await firstValueFrom(TestBed.inject(StoryLauncher).launch());
    expect(id).toBe('game-7');
    expect(port.start).toHaveBeenCalledWith({ playerName: 'Hypatia', mazeId: 'm2', level: 'MEDIUM' });
    expect(TestBed.inject(ViewSettingsService).theme().id).toBe('library');
    expect(story.owns('game-7')).toBe(true);
  });

  it('fails without a story', async () => {
    await expect(firstValueFrom(TestBed.inject(StoryLauncher).launch())).rejects.toThrow();
  });
});
