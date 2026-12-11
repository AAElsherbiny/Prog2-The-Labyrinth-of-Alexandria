import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input } from '@angular/core';
import { HeadingService } from '../maze-view/heading.service';
import { Direction, GameStateDto } from '../models';
import { pharosOf } from '../render/pharos';
import { toScene } from '../render/scene';
import { StoryService } from '../story/story.service';
import { ViewSettingsService } from '../theme/view-settings.service';
import { SecretCardComponent } from './secret-card.component';
import { SecretService } from './secret.service';

/** How long the player must stand still for "There can be only one" (EG4), in milliseconds. */
export const WATCH_MS = { '3d': 5000, '2d': 8000 } as const;
const FACING: Record<string, Direction> = { north: 'UP', south: 'DOWN', west: 'LEFT', east: 'RIGHT' };

/**
 * Story mode's secrets on the game page (EG1 to EG4): the "Knock." hint, the
 * secret card, and the watch on the lighthouse. Put it inside the maze stage,
 * next to `<app-game-end>`; it fills the stage only while a card is open.
 */
@Component({
  selector: 'app-secrets',
  imports: [SecretCardComponent],
  template: `
    @if (secrets.knocks(); as k) {
      <p class="knock" role="status">{{ k === 1 ? 'Knock.' : 'Knock, knock.' }}</p>
    }
    @if (secrets.card(); as c) {
      <app-secret-card [card]="c" (close)="secrets.close()" />
    }`,
  styles: `
    :host { display: contents; }
    .knock { position: absolute; left: 50%; bottom: 18%; transform: translateX(-50%); z-index: 4; margin: 0; padding: 6px 16px;
             border-radius: 999px; background: rgba(20, 14, 9, 0.8); border: 1px solid #6b5232; color: #f0d48e;
             font-family: var(--font-display, Cinzel, serif); font-size: 15px; letter-spacing: 0.08em; pointer-events: none;
             animation: knock 1.6s ease-out both; }
    @keyframes knock { 0% { opacity: 0; transform: translate(-50%, 6px); } 15% { opacity: 1; transform: translate(-50%, 0); }
                       80% { opacity: 1; } 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .knock { animation: none; } }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecretsComponent {
  /** The game's latest state. */
  readonly state = input.required<GameStateDto>();
  /** True while the pause menu is open: time paused does not count as standing still (EG4). */
  readonly paused = input(false);

  protected readonly secrets = inject(SecretService);
  private readonly story = inject(StoryService);
  private readonly view = inject(ViewSettingsService);
  private readonly heading = inject(HeadingService);
  /** When the player last did anything (moved, turned). */
  private still = performance.now();

  constructor() {
    effect(() => {
      this.state();
      this.heading.heading();
      this.paused();
      this.still = performance.now();
    });
    const timer = setInterval(() => this.watch(), 500);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  /**
   * "There can be only one" (EG4): in a lighthouse chapter, standing still long
   * enough while looking at the tower (3D: facing it; 2D: anywhere, as the beam
   * sweeps over the whole maze).
   */
  private watch(): void {
    const state = this.state();
    const mode = this.view.mode();
    if (this.paused()) {
      this.still = performance.now(); // standing still starts again after the pause
      return;
    }
    if (this.view.theme().id !== 'lighthouse' || state.status !== 'RUNNING' || this.secrets.card()
        || !this.story.owns(state.gameId) || performance.now() - this.still < WATCH_MS[mode]) {
      return;
    }
    if (mode === '3d') {
      const pharos = pharosOf(toScene(state));
      if (!pharos || FACING[pharos.side] !== this.heading.heading()) {
        return;
      }
    }
    this.secrets.watchedPharos();
  }
}
