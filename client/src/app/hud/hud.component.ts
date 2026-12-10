import { ChangeDetectionStrategy, Component, DestroyRef, WritableSignal, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameStore } from '../game-store';
import { HudDto } from '../models';
import { HeadingService } from '../maze-view/heading.service';
import { ViewSettingsService } from '../theme/view-settings.service';
import { BEARING_WORDS, compassAngles } from './compass-angles';
import { CompassComponent } from './compass.component';
import { GemIconComponent } from './gem-icon.component';

/** Lives always shown as at least this many heart slots; up to the cap of 5 (TH15, R12). */
const MIN_HEART_SLOTS = 3;
const MAX_LIVES = 5;
const FLASH_MS = 900;

/**
 * The HUD, laid over the maze (DECISIONS HUD1): lives top-left; level, turn
 * and position top-centre; gems top-right; the brass compass bottom-right.
 *
 * Fed by events, as spec 2.4 requires: the values come from HudDto, which the
 * server's HudProjector builds from domain events, and the flashes come from
 * the turn's events (GameStore.events$). The HUD decides nothing (D8).
 */
@Component({
  selector: 'app-hud',
  imports: [CompassComponent, GemIconComponent],
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HudComponent {
  /** The latest HUD values from GET /games/{id}/hud. */
  readonly hud = input.required<HudDto>();

  protected readonly view = inject(ViewSettingsService);
  private readonly heading = inject(HeadingService);
  private readonly destroyRef = inject(DestroyRef);

  /** true for a moment after a LifeLost event: hearts shake, the edges flash red. */
  protected readonly hit = signal(false);
  /** true for a moment after a GemCollected event: the gem plaque glows. */
  protected readonly gained = signal(false);
  /** Text for screen readers, set on LifeLost and GemCollected only (not every turn). */
  protected readonly announcement = signal('');

  /** One entry per heart slot: true = full. At least 3 slots, more when lives go above 3. */
  protected readonly hearts = computed(() => {
    const lives = Math.max(0, Math.min(MAX_LIVES, this.hud().lives));
    return Array.from({ length: Math.max(MIN_HEART_SLOTS, lives) }, (_, i) => i < lives);
  });

  /** Compass rotations: north up in 2D, the camera's heading up in 3D. */
  protected readonly angles = computed(() => {
    const up = this.view.mode() === '3d' ? this.heading.degrees() : 90;
    return compassAngles(this.hud().bearingDegrees, this.hud().bearing === null, up);
  });

  protected readonly compassLabel = computed(() => {
    const b = this.hud().bearing;
    return b === null ? 'Compass: you are on the exit' : `Compass: nearest exit to the ${BEARING_WORDS[b] ?? b}`;
  });

  /** "EASY" → "Easy". */
  protected readonly levelName = computed(() => {
    const level = this.hud().level.toLowerCase();
    return level.charAt(0).toUpperCase() + level.slice(1);
  });

  constructor() {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const flash = (name: string, s: WritableSignal<boolean>) => {
      clearTimeout(timers.get(name));
      s.set(false);
      // Next frame, so a second event right after the first restarts the animation.
      requestAnimationFrame(() => s.set(true));
      timers.set(name, setTimeout(() => s.set(false), FLASH_MS));
    };
    inject(GameStore).events$.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.type === 'LifeLost') {
        flash('hit', this.hit);
        this.announcement.set(`Life lost. ${event.details['livesRemaining'] ?? ''} left.`);
      } else if (event.type === 'GemCollected') {
        flash('gem', this.gained);
        this.announcement.set(`${this.view.theme().gemName} collected.`);
      }
    });
    this.destroyRef.onDestroy(() => timers.forEach((t) => clearTimeout(t)));
  }
}
