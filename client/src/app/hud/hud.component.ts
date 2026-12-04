import { Component, computed, input } from '@angular/core';
import { HudDto } from '../models';

/** Shows lives, position, turn, gems, level and the compass. Draws only what it is given. */
@Component({ // It gives the class extra meaning: "this class is a piece of screen".
  selector: 'app-hud',
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.css',
})
export class HudComponent {
  /** The HUD to draw; the game page passes it with [hud]="store.hud()". */
  hud = input.required<HudDto>(); // hud is a signal, so the template will automatically update when the HUD changes. The game page passes it with [hud]="store.hud()".

  /** One entry per life, so the template can draw one heart each. */
  hearts = computed(() => Array(this.hud().lives).fill(0));
}