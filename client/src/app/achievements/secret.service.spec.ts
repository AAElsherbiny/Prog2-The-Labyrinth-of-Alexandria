import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { GAME_PORT } from '../game-port';
import { EventDto, GameStateDto } from '../models';
import { stateFrom } from '../render/testing/state-builder';
import { StoryService } from '../story/story.service';
import { ViewSettingsService } from '../theme/view-settings.service';
import { AchievementService } from './achievement.service';
import { SecretService } from './secret.service';

const HALL = ['######################', '#S...................#', '######################'];

describe('SecretService (EG1 to EG4, EG6)', () => {
  let secrets: SecretService;
  let story: StoryService;
  let events: Subject<EventDto>;

  /** The hall, all seen, the hero at `x` in the corridor, in game `id`. */
  const at = (x: number, id = 'g1', extra: Partial<GameStateDto> = {}) =>
    stateFrom(HALL, { x, y: 1 }, 30, { gameId: id, ...extra });

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
    events = new Subject<EventDto>();
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_PORT, useValue: { mazes: () => events, levels: () => events, start: () => events, events: () => events } }],
    });
    TestBed.inject(ViewSettingsService).setTheme('library');
    story = TestBed.inject(StoryService);
    story.begin('Hypatia');
    story.attach('g1');
    secrets = TestBed.inject(SecretService);
  });

  it('has no secret in a game outside the story', () => {
    secrets.observe(at(1, 'other'));
    expect(secrets.secret()).toBeNull();
  });

  it('opens the shelf after three knocks, without sending them', () => {
    secrets.observe(at(1));
    const shelf = secrets.secret()!;
    expect(shelf.kind).toBe('shelf');
    secrets.observe(at(shelf.x));
    expect(secrets.intercept('UP')).toBe(true);
    expect(secrets.intercept('UP')).toBe(true);
    expect(secrets.knocks()).toBe(2);
    expect(secrets.card()).toBeNull();
    expect(secrets.intercept('UP')).toBe(true);
    expect(secrets.card()).toEqual({ kind: 'shelf', fresh: true });
    expect(secrets.secret()!.found).toBe(true);
    expect(TestBed.inject(AchievementService).has('knowledge')).toBe(true);
  });

  it('takes every key while the card is open, and lets moves through after', () => {
    secrets.observe(at(1));
    const shelf = secrets.secret()!;
    secrets.observe(at(shelf.x));
    for (let i = 0; i < 3; i++) secrets.intercept('UP');
    expect(secrets.intercept('LEFT')).toBe(true);
    secrets.close();
    expect(secrets.intercept('LEFT')).toBe(false);
    expect(secrets.intercept('UP')).toBe(false); // found: knocking again is an ordinary (refused) move
  });

  it('starts counting again after any other move', () => {
    secrets.observe(at(1));
    const shelf = secrets.secret()!;
    secrets.observe(at(shelf.x));
    secrets.intercept('UP');
    secrets.intercept('UP');
    expect(secrets.intercept('RIGHT')).toBe(false);
    expect(secrets.knocks()).toBe(0);
  });

  it('opens the coins when the hero stands on them (sunken chapter)', () => {
    TestBed.inject(ViewSettingsService).setTheme('sunken');
    secrets.observe(at(1));
    const coins = secrets.secret()!;
    expect(coins.kind).toBe('coins');
    secrets.observe(at(coins.x));
    expect(secrets.card()).toEqual({ kind: 'coins', fresh: true });
    expect(TestBed.inject(AchievementService).has('stack-overflow')).toBe(true);
  });

  it('shows the lighthouse card once per game', () => {
    TestBed.inject(ViewSettingsService).setTheme('lighthouse');
    secrets.observe(at(1));
    secrets.watchedPharos();
    expect(secrets.card()?.kind).toBe('singleton');
    secrets.close();
    secrets.watchedPharos();
    expect(secrets.card()).toBeNull();
  });

  it("counts the story's lost lives from the server's events", () => {
    secrets.observe(at(1));
    events.next({ type: 'LifeLost', turn: 3, details: {} });
    events.next({ type: 'HeroMoved', turn: 4, details: {} });
    expect(story.progress()!.livesLost).toBe(1);
  });
});
