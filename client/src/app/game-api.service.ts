import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Direction, GameStateDto, HudDto, MazeSummaryDto, MoveResultDto, StartGameRequest } from './models';

/** The client's single door to the REST API: one method per endpoint. Only this class uses HttpClient. */
@Injectable({ providedIn: 'root' })
export class GameApiService {
  private http = inject(HttpClient);
  private base = '/api';

  /** @returns the shipped mazes */
  mazes() { return this.http.get<MazeSummaryDto[]>(`${this.base}/mazes`); }
  /** @returns the level ids, e.g. ["EASY","MEDIUM","HARD"] (endpoint added by D) */
  levels() { return this.http.get<string[]>(`${this.base}/levels`); }
  /** @param req the new game's settings @returns the first state (201) */
  start(req: StartGameRequest) { return this.http.post<GameStateDto>(`${this.base}/games`, req); }
  /** @param id game id @returns the current state */
  get(id: string) { return this.http.get<GameStateDto>(`${this.base}/games/${id}`); }
  /** @param id game id @param d direction @returns the new state and this turn's events */
  move(id: string, d: Direction) { return this.http.post<MoveResultDto>(`${this.base}/games/${id}/moves`, { direction: d }); }
  /** @param id game id @returns the HUD built by the server's HudProjector */
  hud(id: string) { return this.http.get<HudDto>(`${this.base}/games/${id}/hud`); }
  /** @param id game id @returns the restarted state (same id, maze, level, seed) */
  restart(id: string) { return this.http.post<GameStateDto>(`${this.base}/games/${id}/restart`, {}); }
  /** @param id game id */
  delete(id: string) { return this.http.delete<void>(`${this.base}/games/${id}`); }
}