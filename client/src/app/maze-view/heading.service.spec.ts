import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { stateFrom } from '../render/testing/state-builder';
import { HeadingService } from './heading.service';

const CORRIDOR = ['#####', '#S..#', '#####']; // open only to the right of the entrance

describe('HeadingService', () => {
  let heading: HeadingService;

  beforeEach(() => {
    heading = TestBed.inject(HeadingService);
    heading.follow(stateFrom(CORRIDOR, { x: 1, y: 1 }, 3, { gameId: 'a' }));
  });

  it('faces the open side at the start of a game', () => {
    expect(heading.heading()).toBe('RIGHT');
  });

  it('turns on left/right and sends nothing', () => {
    expect(heading.fromKey('LEFT')).toBeNull();
    expect(heading.heading()).toBe('UP');
    expect(heading.fromKey('RIGHT')).toBeNull();
    expect(heading.heading()).toBe('RIGHT');
  });

  it('sends forward and back as map directions without turning', () => {
    expect(heading.fromKey('UP')).toBe('RIGHT');
    expect(heading.fromKey('DOWN')).toBe('LEFT');
    expect(heading.heading()).toBe('RIGHT');
  });

  it('keeps the heading while the same game goes on', () => {
    heading.fromKey('LEFT');
    heading.follow(stateFrom(CORRIDOR, { x: 2, y: 1 }, 3, { gameId: 'a', turn: 1 }));
    expect(heading.heading()).toBe('UP');
  });

  it('picks a fresh heading after a restart (same id, turn back to 0)', () => {
    heading.follow(stateFrom(CORRIDOR, { x: 2, y: 1 }, 3, { gameId: 'a', turn: 4 }));
    heading.fromKey('LEFT');
    heading.follow(stateFrom(CORRIDOR, { x: 1, y: 1 }, 3, { gameId: 'a', turn: 0 }));
    expect(heading.heading()).toBe('RIGHT');
  });

  it('picks a fresh heading for a new game', () => {
    heading.fromKey('LEFT');
    heading.follow(stateFrom(['###', '#S#', '#.#', '###'], { x: 1, y: 1 }, 3, { gameId: 'b' }));
    expect(heading.heading()).toBe('DOWN');
  });

  it('reports the heading as a compass angle', () => {
    expect(heading.degrees()).toBe(0); // RIGHT = east
  });
});
