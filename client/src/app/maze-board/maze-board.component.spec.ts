import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MazeBoardComponent } from './maze-board.component';
import { GameStateDto } from '../models';
import { STATE } from '../testing/fixtures';

describe('MazeBoardComponent', () => {
  let fixture: ComponentFixture<MazeBoardComponent>;

  async function show(state: GameStateDto): Promise<void> {
    fixture.componentRef.setInput('state', state); // the required input, before the draw
    await fixture.whenStable();                    // let Angular draw
  }

  /** The element of cell (x, y): the board is drawn row by row, `width` cells per row. */
  function cellAt(x: number, y: number, width = STATE.width): HTMLElement {
    return fixture.nativeElement.querySelectorAll('.board .cell')[y * width + x];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MazeBoardComponent] }).compileComponents();
    fixture = TestBed.createComponent(MazeBoardComponent);
    await show(STATE);
  });

  it('draws one square for each of the 192 cells of a 16 by 12 maze', () => {
    expect(fixture.nativeElement.querySelectorAll('.board .cell').length).toBe(192);
  });

  it('gives the grid one column per maze column', () => {
    const board: HTMLElement = fixture.nativeElement.querySelector('.board');

    expect(board.style.gridTemplateColumns).toContain('repeat(16');
  });

  it('marks a hidden cell as hidden and shows no terrain on it', () => {
    const hiddenWell = cellAt(11, 5); // a well in the maze, but never seen

    expect(hiddenWell.classList.contains('hidden')).toBe(true);
    expect(hiddenWell.classList.contains('well')).toBe(false);
  });

  it('draws a visible wall and a visible entrance with their types', () => {
    expect(cellAt(0, 0).classList.contains('wall')).toBe(true);
    expect(cellAt(1, 1).classList.contains('entrance')).toBe(true);
  });

  it('draws the hero once, on the hero cell', () => {
    expect(cellAt(1, 1).querySelector('.hero')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.board .hero').length).toBe(1);
  });

  it('draws the listed enemy and the listed gem on their cells', () => {
    expect(cellAt(3, 3).querySelector('.enemy')).not.toBeNull();
    expect(cellAt(4, 1).querySelector('.gem')).not.toBeNull();
  });

  it('draws no enemy that is not in the list', async () => {
    await show({ ...STATE, enemies: [] });

    expect(fixture.nativeElement.querySelectorAll('.board .enemy').length).toBe(0);
  });

  it('draws the hero and not the enemy when both stand on one cell', async () => {
    await show({ ...STATE, enemies: [{ x: 1, y: 1 }] });

    expect(cellAt(1, 1).querySelector('.hero')).not.toBeNull();
    expect(cellAt(1, 1).querySelector('.enemy')).toBeNull();
  });

  it('redraws when the state changes: a collected gem disappears and the hero moves', async () => {
    await show({ ...STATE, hero: { x: 4, y: 1 }, gems: [], gemsCollected: 1, turn: 1 });

    expect(cellAt(4, 1).querySelector('.gem')).toBeNull();
    expect(cellAt(4, 1).querySelector('.hero')).not.toBeNull();
    expect(cellAt(1, 1).querySelector('.hero')).toBeNull();
  });

  it('shows a legend under the board', () => {
    expect(fixture.nativeElement.querySelectorAll('.legend li').length).toBeGreaterThanOrEqual(8);
  });
});