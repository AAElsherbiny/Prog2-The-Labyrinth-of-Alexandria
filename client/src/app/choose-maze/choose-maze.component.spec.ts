import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NEVER, Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GAME_PORT, GamePort } from '../game-port';
import { ChooseMazeComponent } from './choose-maze.component';

describe('ChooseMazeComponent (NM1, S1 to S3, S12)', () => {
  let fixture: ComponentFixture<ChooseMazeComponent>;
  let port: GamePort;
  const el = () => fixture.nativeElement as HTMLElement;
  const startButton = () => el().querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const type = (selector: string, text: string) => {
    const input = el().querySelector<HTMLInputElement>(selector)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  function create(p: Partial<GamePort>): void {
    port = {
      mazes: () => of([{ id: 'entrance-hall', name: 'Entrance Hall', width: 16, height: 12 }]),
      levels: () => of(['EASY', 'HARD', 'MEDIUM']),
      start: vi.fn(() => of('g-1')),
      events: () => NEVER,
      ...p,
    };
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: GAME_PORT, useValue: port }] });
    fixture = TestBed.createComponent(ChooseMazeComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('shows a loading state until both lists arrive', () => {
    const mazes = new Subject<never>();
    create({ mazes: () => mazes });
    expect(el().textContent).toContain('Unrolling the maps');
  });

  it('offers "Try again" when the lists fail to load (S3)', () => {
    create({ mazes: () => throwError(() => new Error('down')) });
    expect(el().textContent).toContain('could not be loaded');
  });

  it('lists the levels easy to hard, whatever the server order (A4)', () => {
    create({});
    const levels = [...el().querySelectorAll('.segmented label')].map((l) => l.textContent!.trim());
    expect(levels).toEqual(['easy', 'medium', 'hard']);
  });

  it('keeps Start disabled until there is a name (S2), and with a bad seed (S12)', () => {
    create({});
    expect(startButton().disabled).toBe(true);
    type('#name', 'Hypatia');
    expect(startButton().disabled).toBe(false);
    type('#seed', '1.5');
    expect(startButton().disabled).toBe(true);
    expect(el().querySelector('#seed-help')!.classList).toContain('field-error');
  });

  it('starts the game with the form values and opens it', () => {
    create({});
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    type('#name', '  Hypatia ');
    type('#seed', '42');
    startButton().click();
    expect(port.start).toHaveBeenCalledWith({ playerName: 'Hypatia', mazeId: 'entrance-hall', level: 'EASY', seed: 42 });
    expect(navigate).toHaveBeenCalledWith(['/game', 'g-1']);
  });

  it('shows a picture card for every theme', () => {
    create({});
    expect(el().querySelectorAll('app-theme-picker .card').length).toBe(4);
  });
});
