import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameStore } from '../game-store';
import { HeadingService } from '../maze-view/heading.service';
import { HudDto } from '../models';
import { ViewSettingsService } from '../theme/view-settings.service';

/** Shows lives, position, turn, gems, level and the compass. Draws only what it is given. */
@Component({ // It gives the class extra meaning: "this class is a piece of screen".
  selector: 'app-hud',
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.css',
})
export class HudComponent {
  private readonly view = inject(ViewSettingsService);
  private readonly heading = inject(HeadingService);

  /** The HUD to draw; the game page passes it with [hud]="store.hud()". */
  hud = input.required<HudDto>(); // hud is a signal, so the template will automatically update when the HUD changes. The game page passes it with [hud]="store.hud()".

  /** True for a short moment after a LifeLost event; the template adds the "flash" class. */
  flashHeart = signal(false);

  /** One entry per life, so the template can draw one heart each. */
  hearts = computed(() => Array(this.hud().lives).fill(0));


  /**
   * CSS rotation for the compass arrow.
   * Server: 0 = east, 90 = north (counter-clockwise). CSS rotate() turns clockwise, so we use the negative.
   * In 3D the compass turns with the camera, so an arrow pointing up means "ahead" (TH17).
   */
  arrowRotation = computed(() => {
    const bearing = this.hud().bearingDegrees;
    const angle = this.view.mode() === '3d' ? bearing - this.heading.degrees() + 90 : bearing;
    return `rotate(${-angle}deg)`;
  });

  /**
   * Angular creates the component, so the constructor runs once when the HUD first appears.
   */
  constructor() {
    inject(GameStore).events$.pipe(takeUntilDestroyed()).subscribe(e => {
      if (e.type === 'LifeLost') {          // react to the server's event; never calculate lives here
        this.flashHeart.set(true);
        setTimeout(() => this.flashHeart.set(false), 600);
      }
    });
  }
}