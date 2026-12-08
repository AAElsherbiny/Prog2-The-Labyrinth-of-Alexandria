// Must match the Java records in api/dto exactly: a misspelled field gives "undefined", not an error.
export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
export type Visibility = 'VISIBLE' | 'EXPLORED' | 'HIDDEN';
export type CellType = 'WALL' | 'FLOOR' | 'ENTRANCE' | 'EXIT' | 'WELL' | 'LOOPHOLE';
export type Status = 'RUNNING' | 'WON' | 'LOST';

export interface PositionDto { x: number; y: number; }
export interface CellDto { x: number; y: number; visibility: Visibility; type: CellType | null; }
export interface ScoreDto { gemsCollected: number; turns: number; livesRemaining: number; elapsedSeconds: number; }

export interface GameStateDto {
  gameId: string; playerName: string; mazeId: string; level: string;
  width: number; height: number; cells: CellDto[];
  hero: PositionDto; lives: number; turn: number; gemsCollected: number;
  enemies: PositionDto[]; gems: PositionDto[]; status: Status; score: ScoreDto | null;
}

export interface HudDto {
  lives: number; position: PositionDto; turn: number; gemsCollected: number;
  level: string; bearing: string | null; bearingDegrees: number; status: Status;
}

export interface EventDto { type: string; turn: number; details: Record<string, unknown>; }
export interface MoveResultDto { state: GameStateDto; events: EventDto[]; }
export interface MazeSummaryDto { id: string; name: string; width: number; height: number; }
export interface StartGameRequest { playerName: string; mazeId: string; level: string; seed?: number; }
export interface ErrorDto { timestamp: string; status: number; error: string; message: string; path: string; }