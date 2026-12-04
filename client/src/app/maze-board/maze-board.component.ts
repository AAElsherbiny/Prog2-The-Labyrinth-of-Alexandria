import { Component, input } from '@angular/core';
import { GameStateDto } from '../models';

@Component({
  imports: [],
  selector: 'app-maze-board',
  styleUrl: './maze-board.component.css',
  templateUrl: './maze-board.component.html',
})
export class MazeBoardComponent {
  /** The state to draw; the game page passes it with [state]="store.state()". */
  state = input.required<GameStateDto>();
}