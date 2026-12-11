import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ScoreDto } from '../models';
import { CHAPTERS } from './story-chapters';
import { StoryService } from './story.service';

const MAZES = [
  { id: 'entrance-hall', name: 'Entrance Hall', width: 16, height: 12 },
  { id: 'kom-el-shoqafa', name: 'Kom el-Shoqafa', width: 20, height: 15 },
];
const score = (n: number): ScoreDto => ({ gemsCollected: n, turns: 10 * n, livesRemaining: 3, elapsedSeconds: 60 * n });

describe('StoryService (ST1 to ST7)', () => {
  let story: StoryService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
    story = TestBed.inject(StoryService);
  });

  it('has no story until one begins', () => {
    expect(story.progress()).toBeNull();
    expect(story.chapter()).toBeNull();
    expect(() => story.request(MAZES)).toThrow();
  });

  it('starts at chapter 1, catacombs on EASY, with the trimmed name', () => {
    story.begin('  Hypatia ');
    expect(story.chapter()).toBe(CHAPTERS[0]);
    expect(story.request(MAZES)).toEqual({ playerName: 'Hypatia', mazeId: 'entrance-hall', level: 'EASY' });
  });

  it('refuses a blank name', () => {
    expect(() => story.begin('   ')).toThrow();
  });

  it('runs the chapters in the order of ST1, the mazes going round (ST7 default)', () => {
    story.begin('Hypatia');
    const seen: string[] = [];
    for (let i = 0; i < CHAPTERS.length; i++) {
      const req = story.request(MAZES);
      seen.push(`${story.chapter()!.theme}:${req.level}:${req.mazeId}`);
      story.attach(`g${i}`);
      story.recordWin(`g${i}`, score(i + 1));
      story.advance();
    }
    expect(seen).toEqual([
      'catacombs:EASY:entrance-hall', 'library:MEDIUM:kom-el-shoqafa',
      'sunken:MEDIUM:entrance-hall', 'lighthouse:HARD:kom-el-shoqafa',
    ]);
    expect(story.complete()).toBe(true);
  });

  it('moves on only after the chapter was won (ST2)', () => {
    story.begin('Hypatia');
    story.attach('g1');
    expect(() => story.advance()).toThrow();
    expect(() => story.recordWin('other', score(1))).toThrow();
    story.recordWin('g1', score(1));
    expect(story.advance()).toBe(CHAPTERS[1]);
    expect(story.progress()!.gameId).toBeNull();
    expect(story.owns('g1')).toBe(false);
  });

  it('adds up the scores the server sent (ST5)', () => {
    story.begin('Hypatia');
    story.attach('g1');
    story.recordWin('g1', score(1));
    story.advance();
    story.attach('g2');
    story.recordWin('g2', score(2));
    expect(story.totals()).toEqual({ gemsCollected: 3, turns: 30, livesRemaining: 6, elapsedSeconds: 180 });
  });

  it('counts lives lost in the whole story (EG6), from zero at each new story', () => {
    story.begin('Hypatia');
    story.recordLifeLost();
    story.recordLifeLost();
    expect(story.progress()!.livesLost).toBe(2);
    story.begin('Hypatia');
    expect(story.progress()!.livesLost).toBe(0);
  });

  it('survives a reload of the page (sessionStorage, S7)', () => {
    story.begin('Hypatia');
    story.attach('g1');
    TestBed.resetTestingModule();
    const again = TestBed.inject(StoryService);
    expect(again.owns('g1')).toBe(true);
    again.quit();
    expect(sessionStorage.getItem('labyrinth.story')).toBeNull();
  });
});

describe('storyBadges (EG6)', () => {
  it('gives Untouched for no life lost, Off by one for one life left at the end', async () => {
    const { storyBadges } = await import('./game-end.component');
    expect(storyBadges(0, 3)).toEqual(['untouched']);
    expect(storyBadges(2, 1)).toEqual(['off-by-one']);
    expect(storyBadges(0, 1)).toEqual(['untouched', 'off-by-one']);
    expect(storyBadges(1, 2)).toEqual([]);
  });
});
