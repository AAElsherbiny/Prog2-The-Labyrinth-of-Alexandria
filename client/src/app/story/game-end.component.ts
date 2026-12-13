import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, timer } from 'rxjs';
import { AchievementService } from '../achievements/achievement.service';
import { AchievementId } from '../achievements/achievements';
import { ChapterLine, FinishPanelComponent, StoryEnd } from '../finish-panel/finish-panel.component';
import { GameStateDto } from '../models';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ChapterCardComponent } from './chapter-card.component';
import { StoryLauncher } from './story-launcher';
import { CHAPTERS, Chapter } from './story-chapters';
import { StoryService } from './story.service';

/** How long a chapter's title card stays at least, in milliseconds. */
export const CARD_MS = 2600;

/**
 * What the game page shows when a game has ended: the finish panel, and in
 * story mode what follows it (ST2 to ST6). Put it inside the maze stage when
 * the state's status is not RUNNING; it fills the stage.
 *
 * - A story chapter the server reported WON is recorded with its score (ST5).
 *   "Next chapter" shows the next chapter's title card, starts its game and
 *   opens it; after the last chapter the panel shows the whole story.
 * - "Try again" and "Restart" are handed to the game page (`restart`), which
 *   owns the store: it replays the same game (R9, ST4).
 * - "New maze" opens "choose a maze"; "Leave story" ends the story and goes home.
 */
@Component({
  selector: 'app-game-end',
  imports: [FinishPanelComponent, ChapterCardComponent],
  template: `
    @if (state().status !== 'RUNNING') {
      <app-finish-panel [status]="state().status" [score]="state().score" [theme]="view.theme()" [story]="storyEnd()"
                        (restart)="restart.emit()" (newMaze)="newMaze()" (next)="next()" (leave)="leave()" />
    }
    @if (card(); as c) {
      <app-chapter-card [chapter]="c" [waiting]="true" />
    }`,
  styles: `:host { display: contents; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameEndComponent {
  /** The game's latest state, as the server sent it. */
  readonly state = input.required<GameStateDto>();
  /** Restart or Try again was clicked: the game page restarts the game through the store. */
  readonly restart = output<void>();

  protected readonly view = inject(ViewSettingsService);
  private readonly story = inject(StoryService);
  private readonly launcher = inject(StoryLauncher);
  private readonly router = inject(Router);
  private readonly achievements = inject(AchievementService);
  /** The next chapter's card, while its game starts. */
  protected readonly card = signal<Chapter | null>(null);

  /** Story details for the panel, or null for an ordinary game. */
  protected readonly storyEnd = computed<StoryEnd | null>(() => {
    const state = this.state();
    const progress = this.story.progress();
    const chapter = this.story.chapter();
    if (!progress || !chapter || !this.story.owns(state.gameId)) {
      return null;
    }
    const next = CHAPTERS[chapter.number] ?? null;
    const end: StoryEnd = { chapter: chapter.number, title: chapter.title, next: next?.title ?? null };
    if (state.status === 'WON' && this.story.complete()) {
      end.breakdown = CHAPTERS.map((c, i): ChapterLine => ({ number: c.number, title: c.title, score: progress.scores[i]! }));
      end.total = this.story.totals();
      end.badges = storyBadges(progress.livesLost, state.score?.livesRemaining ?? null);
    }
    return end;
  });

  constructor() {
    // Record a won chapter as soon as the server reports it (ST2, ST5).
    // Only the state is tracked: recording changes the story's signal, which must
    // not run this effect again.
    effect(() => {
      const state = this.state();
      untracked(() => {
        if (state.status === 'WON' && state.score && this.story.owns(state.gameId)) {
          this.story.recordWin(state.gameId, state.score);
          if (this.story.complete()) { // the whole story is done: its two achievements (EG6)
            const lost = this.story.progress()!.livesLost;
            storyBadges(lost, state.score.livesRemaining).forEach((id) => this.achievements.unlock(id));
          }
        }
      });
    });
  }

  /** Next chapter: its title card, its game started meanwhile, then the game page. */
  protected next(): void {
    const chapter = this.story.advance();
    if (!chapter) {
      return; // the last chapter: the panel already shows the whole story
    }
    this.card.set(chapter);
    forkJoin([this.launcher.launch(), timer(CARD_MS)]).subscribe({
      next: ([id]) => {
        this.card.set(null);
        void this.router.navigate(['/game', id]);
      },
      error: () => {
        this.card.set(null); // the error banner says why; the panel stays
      },
    });
  }

  protected newMaze(): void {
    this.story.quit();
    void this.router.navigate(['/play']);
  }

  protected leave(): void {
    this.story.quit();
    void this.router.navigate(['/']);
  }
}

/**
 * The story's own achievements (EG6), earned over all four chapters:
 * "Untouched" when the server reported no lost life in the whole story,
 * "Off by one" when the last escape left exactly one life. Both come from
 * what the server sent (its LifeLost events, its score); nothing is decided here.
 *
 * @param livesLost lives lost in the whole story (StoryService)
 * @param lastLives lives left in the final chapter's score, or null
 * @return the achievements earned, in display order
 */
export function storyBadges(livesLost: number, lastLives: number | null): AchievementId[] {
  const badges: AchievementId[] = [];
  if (livesLost === 0) badges.push('untouched');
  if (lastLives === 1) badges.push('off-by-one');
  return badges;
}
