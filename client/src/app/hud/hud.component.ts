import { Component, input } from '@angular/core';
import { HudDto } from '../models';

/** Shows lives, position, turn, gems, level and the compass. Draws only what it is given. */
@Component({
  selector: 'app-hud',
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.css',
})
export class HudComponent {
  /** The HUD to draw; the game page passes it with [hud]="store.hud()". */
  hud = input.required<HudDto>();
}