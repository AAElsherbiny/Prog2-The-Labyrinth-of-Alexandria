import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GameStateDto } from '../models';
import { buildBoardCells } from './board-cells';

/** One line of the legend under the board. */
interface LegendItem {
  /** The CSS class that gives the swatch its colour (the same class the board cells use). */
  swatch: string;
  label: string;
}

/** The colours of the board explained. Fixed text; nothing here comes from the server. */
const LEGEND: readonly LegendItem[] = [
  { swatch: 'floor', label: 'Floor' },
  { swatch: 'wall', label: 'Wall' },
  { swatch: 'entrance', label: 'Entrance' },
  { swatch: 'exit', label: 'Exit' },
  { swatch: 'well', label: 'Well' },
  { swatch: 'loophole', label: 'Loophole' },
  { swatch: 'floor explored', label: 'Seen before' },
  { swatch: 'hidden', label: 'Not seen' },
];

/**
 * Draws the labyrinth: one square per cell, with the hero, the enemies and the gems on top.
 *
 * A presentational component: it receives the game state as its only input and draws it. It
 * never fetches, stores or decides anything, so the same state always gives the same picture.
 * The server has already applied the fog, so the board draws exactly what it receives.
 */
@Component({
  selector: 'app-maze-board',
  templateUrl: './maze-board.component.html',
  styleUrl: './maze-board.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazeBoardComponent {
  /** The state to draw; the game page passes it with [state]="state" inside its @if. */
  state = input.required<GameStateDto>();

  /** The squares to draw, rebuilt only when the state changes. */
  readonly cells = computed(() => buildBoardCells(this.state()));

  /** The CSS grid has one column per maze column. */
  readonly columns = computed(() => `repeat(${this.state().width}, var(--cell))`);

  /** 22px squares, shrunk for wide mazes (up to 40 columns) so the board fits the screen. */
  readonly cellSize = computed(() => `min(22px, calc(90vw / ${this.state().width}))`);

  readonly legend = LEGEND;
}