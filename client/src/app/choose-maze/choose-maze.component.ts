import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ErrorService } from '../error.service';
import { GAME_PORT } from '../game-port';
import { MazeSummaryDto } from '../models';
import { StoryService } from '../story/story.service';
import { ThemePickerComponent } from '../theme-picker/theme-picker.component';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ViewToggleComponent } from '../view-toggle/view-toggle.component';
import { parseSeed } from './seed';

/** Levels in the order they are offered, whatever order the server lists them in (A4). */
const LEVEL_ORDER = ['EASY', 'MEDIUM', 'HARD'];

/**
 * "Choose a maze" (NM1): name, maze, difficulty and optional seed, as on the
 * old start screen (S1 to S3, S10, S12), plus the theme (cards with a picture
 * of each theme) and the view (2D or 3D). One ordinary game.
 *
 * The lists load with a loading state, and an error state with "Try again".
 * Start stays disabled until the form is valid; a server refusal shows its
 * message in the banner, cleared when Start is pressed again.
 */
@Component({
  selector: 'app-choose-maze',
  imports: [ThemePickerComponent, ViewToggleComponent],
  templateUrl: './choose-maze.component.html',
  styleUrl: './choose-maze.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChooseMazeComponent {
  private readonly port = inject(GAME_PORT);
  private readonly router = inject(Router);
  private readonly story = inject(StoryService);
  protected readonly errors = inject(ErrorService);
  protected readonly view = inject(ViewSettingsService);

  protected readonly phase = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly mazes = signal<MazeSummaryDto[]>([]);
  protected readonly levels = signal<string[]>([]);
  protected readonly name = signal('');
  protected readonly mazeId = signal('');
  protected readonly level = signal('');
  protected readonly seedText = signal('');
  protected readonly starting = signal(false);
  /** Set once Start was pressed, so errors show only after a try. */
  protected readonly tried = signal(false);

  protected readonly nameOk = computed(() => this.name().trim().length > 0);
  protected readonly seed = computed(() => parseSeed(this.seedText()));
  protected readonly valid = computed(() =>
    this.nameOk() && !!this.mazeId() && !!this.level() && this.seed().ok);

  constructor() {
    this.load();
  }

  /** Loads both lists at once (S1); on failure shows "Try again" (S3). */
  protected load(): void {
    this.phase.set('loading');
    forkJoin([this.port.mazes(), this.port.levels()]).subscribe({
      next: ([mazes, levels]) => {
        this.mazes.set(mazes);
        const sorted = [...levels].sort((a, b) => rank(a) - rank(b));
        this.levels.set(sorted);
        this.mazeId.update((id) => id || mazes[0]?.id || '');
        this.level.update((l) => l || sorted[0] || '');
        this.phase.set('ready');
      },
      error: () => this.phase.set('failed'),
    });
  }

  /** Starts the game and opens it; the server's message shows if it refuses (S10). */
  protected start(): void {
    this.tried.set(true);
    const seed = this.seed();
    if (!this.valid() || !seed.ok || this.starting()) {
      return;
    }
    this.errors.clear();
    this.starting.set(true);
    this.story.quit();
    this.port.start({ playerName: this.name().trim(), mazeId: this.mazeId(), level: this.level(), seed: seed.seed ?? undefined })
      .subscribe({
        next: (id) => void this.router.navigate(['/game', id]),
        error: () => this.starting.set(false),
      });
  }

  protected back(): void {
    void this.router.navigate(['/']);
  }
}

function rank(level: string): number {
  const i = LEVEL_ORDER.indexOf(level.toUpperCase());
  return i < 0 ? LEVEL_ORDER.length : i;
}
