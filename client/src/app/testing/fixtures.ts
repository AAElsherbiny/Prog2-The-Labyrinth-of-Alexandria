import {
  CellDto, CellType, ErrorDto, GameStateDto, HudDto, MazeSummaryDto, MoveResultDto, Visibility,
} from '../models';

// 16x12 test maze. # wall, . floor, S entrance, E exit, W well, 1 loophole pair.
const ROWS = [
  '################',
  '#S.....#.......#',
  '#.####.#.####..#',
  '#.#..1.#....#..#',
  '#.#.####.##.#..#',
  '#...#......W#..#',
  '###.#.####..#..#',
  '#...#.W..#..#..#',
  '#.###.##.#.##..#',
  '#..1....##....E#',
  '#.##.##....##..#',
  '################',
];
// What the server would send for each cell: V visible, X explored, H hidden.
// Written out by hand, NOT calculated, so no fog rule lives in TypeScript.
const MASK = [
  ...Array(5).fill('VVVVVHHHHHHHHHHH'),
  ...Array(7).fill('HHHHHHHHHHHHHHHH'),
];

/** Turns the two text grids into row-major CellDto[] (y outer, x inner), like the server. */
function cells(): CellDto[] {
  const types: Record<string, CellType> = { '#': 'WALL', '.': 'FLOOR', S: 'ENTRANCE', E: 'EXIT', W: 'WELL', '1': 'LOOPHOLE' };
  const vis: Record<string, Visibility> = { V: 'VISIBLE', X: 'EXPLORED', H: 'HIDDEN' };
  const out: CellDto[] = [];
  ROWS.forEach((row, y) => [...row].forEach((ch, x) => {
    const visibility = vis[MASK[y][x]];
    out.push({ x, y, visibility, type: visibility === 'HIDDEN' ? null : types[ch] });
  }));
  return out;
}

export const MAZES: MazeSummaryDto[] = [
  { id: 'entrance-hall', name: 'Entrance Hall', width: 16, height: 12 },
  { id: 'kom-el-shoqafa', name: 'Kom el Shoqafa', width: 24, height: 16 },
];

export const STATE: GameStateDto = {
  gameId: 'test-game', playerName: 'Tester', mazeId: 'entrance-hall', level: 'EASY',
  width: 16, height: 12, cells: cells(),
  hero: { x: 1, y: 1 }, lives: 3, turn: 0, gemsCollected: 0,
  enemies: [{ x: 3, y: 3 }], gems: [{ x: 4, y: 1 }], status: 'RUNNING', score: null,
};

export const HUD: HudDto = {
  lives: 3, position: { x: 1, y: 1 }, turn: 0, gemsCollected: 0,
  level: 'EASY', bearing: 'SE', bearingDegrees: 328.4, status: 'RUNNING',
};

export const MOVE: MoveResultDto = {
  state: { ...STATE, turn: 1, lives: 2 },
  events: [
    { type: 'HeroMoved', turn: 1, details: { from: { x: 10, y: 5 }, to: { x: 11, y: 5 } } },
    { type: 'LifeLost', turn: 1, details: { livesRemaining: 2 } },
  ],
};

export const ERROR_409: ErrorDto = {
  timestamp: '2026-12-04T20:00:00Z', status: 409, error: 'Conflict',
  message: 'The game is already over', path: '/api/games/test-game/moves',
};