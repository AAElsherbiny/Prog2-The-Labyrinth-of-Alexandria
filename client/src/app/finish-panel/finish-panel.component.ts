import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, input, output, viewChild } from '@angular/core';
import { AchievementIconComponent } from '../achievements/achievement-icon.component';
import { AchievementId, achievement } from '../achievements/achievements';
import { GemIconComponent } from '../hud/gem-icon.component';
import { ScoreDto, Status } from '../models';
import { ThemeDefinition } from '../theme/theme';

/** One chapter's line in the story's final breakdown (ST5). */
export interface ChapterLine {
  number: number;
  title: string;
  score: ScoreDto;
}

/** What the panel shows when the game was a story chapter. */
export interface StoryEnd {
  /** The chapter just played, 1 to 4. */
  chapter: number;
  title: string;
  /** The next chapter's title, or null after the last. */
  next: string | null;
  /** After the last chapter: each chapter's score and the total (ST5). */
  breakdown?: ChapterLine[];
  total?: ScoreDto;
  /** After the last chapter: the story's achievements earned (EG6). */
  badges?: AchievementId[];
}

/**
 * The end-of-game panel (S8, S11), laid over the middle of the maze: won or
 * lost (from the status the server sent), then the score with an icon each,
 * as in the HUD: the theme's gem, hearts for the lives left, footsteps for
 * the turns, an hourglass for the time. Buttons: Restart and New maze; in
 * story mode, Next chapter after a win, or Try again and Leave story after a
 * loss; after the last chapter, the whole story's breakdown and total.
 *
 * Presentational: it decides nothing and only emits what was clicked.
 */
@Component({
  selector: 'app-finish-panel',
  imports: [GemIconComponent, AchievementIconComponent],
  templateUrl: './finish-panel.component.html',
  styleUrl: './finish-panel.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinishPanelComponent {
  /** WON or LOST, as the server sent it. RUNNING shows nothing. */
  readonly status = input.required<Status>();
  /** The score in the final state; null shows dashes. */
  readonly score = input<ScoreDto | null>(null);
  /** The theme, for the gem icon and its name. */
  readonly theme = input.required<ThemeDefinition>();
  /** Set when the game was a story chapter. */
  readonly story = input<StoryEnd | null>(null);

  /** Restart: the same game again (same seed, R9; also "Try again" in a story, ST4). */
  readonly restart = output<void>();
  /** New maze: back to "choose a maze". */
  readonly newMaze = output<void>();
  /** Next chapter (story, after a win). */
  readonly next = output<void>();
  /** Leave the story (back to the start page). */
  readonly leave = output<void>();

  private readonly first = viewChild<ElementRef<HTMLButtonElement>>('first');

  protected readonly won = computed(() => this.status() === 'WON');
  protected readonly finale = computed(() => this.won() && !!this.story()?.breakdown);
  protected readonly title = computed(() => {
    if (this.finale()) return 'Out of the labyrinth';
    return this.won() ? 'You escaped!' : 'Game over';
  });
  protected readonly line = computed(() => {
    const story = this.story();
    if (this.finale()) return 'The fire of Pharos lights your way home across the harbour.';
    if (story && this.won()) return story.next ? `The way on leads into ${story.next}.` : '';
    if (story) return 'The labyrinth keeps you, for now. Try the chapter again.';
    return this.won() ? 'Daylight at last.' : 'The labyrinth keeps you, for now.';
  });
  /** The score shown: the story's total after the last chapter, else this game's. */
  protected readonly shown = computed(() => (this.finale() ? (this.story()?.total ?? null) : this.score()));
  protected readonly gemLabel = computed(() => plural(this.theme().gemName, this.shown()?.gemsCollected ?? 0));
  protected readonly roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  protected readonly time = time;
  protected readonly achievement = achievement;

  constructor() {
    // Move focus into the panel so the keyboard reaches its buttons at once.
    afterNextRender(() => this.first()?.nativeElement.focus());
  }
}

/**
 * Elapsed seconds as m:ss (or h:mm:ss).
 *
 * @param seconds whole seconds, 0 or more
 * @return the time as a clock shows it
 */
export function time(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** "Emerald" → "Emeralds" unless there is exactly one. */
function plural(name: string, n: number): string {
  return n === 1 ? name : `${name}s`;
}
