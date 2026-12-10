import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ScoreDto } from '../models';
import { CATACOMBS } from '../theme/themes/catacombs.theme';
import { FinishPanelComponent, StoryEnd, time } from './finish-panel.component';

const SCORE: ScoreDto = { gemsCollected: 2, turns: 57, livesRemaining: 3, elapsedSeconds: 125 };

describe('FinishPanelComponent (S8, S11)', () => {
  let fixture: ComponentFixture<FinishPanelComponent>;
  let ref: ComponentRef<FinishPanelComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const buttons = () => [...el().querySelectorAll('.actions button')].map((b) => b.textContent!.trim());

  beforeEach(() => {
    fixture = TestBed.createComponent(FinishPanelComponent);
    ref = fixture.componentRef;
    ref.setInput('theme', CATACOMBS);
    ref.setInput('score', SCORE);
  });

  it('says "You escaped!" for WON, and shows all four score values', () => {
    ref.setInput('status', 'WON');
    fixture.detectChanges();
    expect(el().querySelector('h2')!.textContent).toContain('You escaped!');
    const values = [...el().querySelectorAll('.stats .value')].map((v) => v.textContent!.trim());
    expect(values).toEqual(['2', '3', '57', '2:05']);
    expect(el().querySelector('.stats')!.textContent).toContain('Emeralds');
    expect(buttons()).toEqual(['Restart', 'New maze']);
  });

  it('says "Game over" for LOST', () => {
    ref.setInput('status', 'LOST');
    fixture.detectChanges();
    expect(el().querySelector('h2')!.textContent).toContain('Game over');
  });

  it('shows dashes when the state has no score', () => {
    ref.setInput('status', 'LOST');
    ref.setInput('score', null);
    fixture.detectChanges();
    expect(el().querySelector('.stats .value')!.textContent!.trim()).toBe('–');
  });

  it('emits what was clicked', () => {
    ref.setInput('status', 'WON');
    fixture.detectChanges();
    let restarts = 0;
    let news = 0;
    fixture.componentInstance.restart.subscribe(() => restarts++);
    fixture.componentInstance.newMaze.subscribe(() => news++);
    const [restart, newMaze] = el().querySelectorAll<HTMLButtonElement>('.actions button');
    restart.click();
    newMaze.click();
    expect([restarts, news]).toEqual([1, 1]);
  });

  it('in a story: Next chapter after a win, Try again after a loss (ST4)', () => {
    const story: StoryEnd = { chapter: 1, title: 'The Forgotten Catacombs', next: 'The Lost Library' };
    ref.setInput('story', story);
    ref.setInput('status', 'WON');
    fixture.detectChanges();
    expect(el().querySelector('.eyebrow')!.textContent).toContain('Chapter I');
    expect(buttons()).toEqual(['Next chapter ›', 'Leave story']);
    ref.setInput('status', 'LOST');
    fixture.detectChanges();
    expect(buttons()).toEqual(['Try again', 'Leave story']);
  });

  it('after the last chapter: the story total and a line per chapter (ST5)', () => {
    const total: ScoreDto = { gemsCollected: 7, turns: 200, livesRemaining: 11, elapsedSeconds: 600 };
    ref.setInput('story', {
      chapter: 4, title: 'The Lighthouse of Pharos', next: null, total,
      breakdown: [1, 2, 3, 4].map((n) => ({ number: n, title: `Chapter ${n}`, score: SCORE })),
    } satisfies StoryEnd);
    ref.setInput('status', 'WON');
    fixture.detectChanges();
    expect(el().querySelectorAll('.breakdown tbody tr').length).toBe(4);
    expect(el().querySelector('.stats .value')!.textContent!.trim()).toBe('7');
    expect(buttons()).toEqual(['Home', 'Choose a maze']);
  });
});

describe('time', () => {
  it('formats seconds as m:ss, and h:mm:ss past an hour', () => {
    expect(time(0)).toBe('0:00');
    expect(time(65)).toBe('1:05');
    expect(time(3725)).toBe('1:02:05');
  });
});
