import { buildBoardCells } from './board-cells';
import { GameStateDto } from '../models';
import { STATE } from '../testing/fixtures';

/** The fixture has 16 columns; cell (x, y) is at index y * 16 + x because cells are row by row. */
const at = (cells: ReturnType<typeof buildBoardCells>, x: number, y: number) => cells[y * 16 + x];

describe('buildBoardCells', () => {
  it('gives one square per cell, row by row', () => {
    const cells = buildBoardCells(STATE);

    expect(cells).toHaveLength(192);
    expect(cells[0].key).toBe('0,0');
    expect(cells[1].key).toBe('1,0');
    expect(cells[16].key).toBe('0,1');
  });

  it('draws a visible cell with its visibility and its type', () => {
    const cells = buildBoardCells(STATE);

    expect(at(cells, 0, 0).classes).toBe('cell visible wall');
    expect(at(cells, 1, 1).classes).toBe('cell visible entrance');
    expect(at(cells, 2, 1).classes).toBe('cell visible floor');
  });

  it('draws a hidden cell with no type, even where a well really is', () => {
    // (11, 5) is a well in the fixture maze, but the server sent it hidden, with type null.
    const hiddenWell = at(buildBoardCells(STATE), 11, 5);

    expect(hiddenWell.classes).toBe('cell hidden');
    expect(hiddenWell.classes).not.toContain('well');
  });

  it('draws an explored cell dimmed but with its type', () => {
    // (6, 1) is hidden in the fixture; an explored cell comes from the server with its type.
    const explored: GameStateDto = {
      ...STATE,
      cells: STATE.cells.map(c => (c.x === 6 && c.y === 1 ? { ...c, visibility: 'EXPLORED', type: 'FLOOR' } : c)),
    };

    expect(at(buildBoardCells(explored), 6, 1).classes).toBe('cell explored floor');
  });

  it('puts the hero, the listed enemy and the listed gem on their own cells only', () => {
    const cells = buildBoardCells(STATE);

    expect(at(cells, 1, 1).occupant).toBe('hero');
    expect(at(cells, 3, 3).occupant).toBe('enemy');
    expect(at(cells, 4, 1).occupant).toBe('gem');
    expect(cells.filter(c => c.occupant === 'hero')).toHaveLength(1);
    expect(cells.filter(c => c.occupant === 'enemy')).toHaveLength(1);
    expect(cells.filter(c => c.occupant === 'gem')).toHaveLength(1);
  });

  it('draws no enemy that the server did not list', () => {
    const none = buildBoardCells({ ...STATE, enemies: [] });

    expect(none.filter(c => c.occupant === 'enemy')).toHaveLength(0);
  });

  it('draws the hero over an enemy, and an enemy over a gem, when they share a cell', () => {
    const heroAndEnemy = buildBoardCells({ ...STATE, enemies: [{ x: 1, y: 1 }] });
    const enemyAndGem = buildBoardCells({ ...STATE, gems: [{ x: 3, y: 3 }] });

    expect(at(heroAndEnemy, 1, 1).occupant).toBe('hero');
    expect(at(enemyAndGem, 3, 3).occupant).toBe('enemy');
  });

  it('follows the state: a moved hero is drawn on the new cell', () => {
    const moved = buildBoardCells({ ...STATE, hero: { x: 2, y: 1 } });

    expect(at(moved, 1, 1).occupant).toBe(null);
    expect(at(moved, 2, 1).occupant).toBe('hero');
  });

  it('adds no type class when a cell has no type', () => {
    const noType: GameStateDto = {
      ...STATE,
      cells: STATE.cells.map(c => (c.x === 2 && c.y === 1 ? { ...c, type: null } : c)),
    };

    expect(at(buildBoardCells(noType), 2, 1).classes).toBe('cell visible');
  });
});