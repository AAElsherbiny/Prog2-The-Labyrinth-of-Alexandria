import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { Direction, StartGameRequest } from '../models';
import { HUD, MAZES, MOVE, STATE } from './fixtures';

/** Same methods as GameApiService, but answers instantly with fixtures. Used until day 5 and in tests. */
@Injectable()
export class FakeGameApiService {
  mazes() { return of(MAZES); }
  levels() { return of(['EASY', 'MEDIUM', 'HARD']); }
  start(_req: StartGameRequest) { return of(STATE); }
  get(_id: string) { return of(STATE); }
  move(_id: string, _d: Direction) { return of(MOVE); }
  hud(_id: string) { return of(HUD); }
  restart(_id: string) { return of(STATE); }
  delete(_id: string) { return of(undefined); }
}