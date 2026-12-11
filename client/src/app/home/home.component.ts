import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, timer } from 'rxjs';
import { AchievementService } from '../achievements/achievement.service';
import { AchievementsListComponent } from '../achievements/achievements-list.component';
import { ErrorService } from '../error.service';
import { IntroComponent } from '../intro/intro.component';
import { IntroService } from '../intro/intro.service';
import { ChapterCardComponent } from '../story/chapter-card.component';
import { CARD_MS } from '../story/game-end.component';
import { StoryLauncher } from '../story/story-launcher';
import { CHAPTERS, Chapter, ROMAN } from '../story/story-chapters';
import { StoryService } from '../story/story.service';

/**
 * The start page: the intro first (first visit only, TH13), then the title
 * and two ways to play. Story mode (ST1) asks only for a name and starts
 * chapter 1, or continues a story already under way. "Choose a maze" opens
 * the full form (NM1).
 */
@Component({
  selector: 'app-home',
  imports: [IntroComponent, ChapterCardComponent, AchievementsListComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  protected readonly intro = inject(IntroService);
  protected readonly errors = inject(ErrorService);
  protected readonly story = inject(StoryService);
  protected readonly achievements = inject(AchievementService);
  /** True while the achievements list is open. */
  protected readonly showAchievements = signal(false);
  private readonly launcher = inject(StoryLauncher);
  private readonly router = inject(Router);

  protected readonly chapters = CHAPTERS;
  protected readonly roman = ROMAN;
  /** The story's map: from the catacombs to the lighthouse (drawn for the start page). */
  protected readonly storyPicture = 'assets/home/story-map.jpg';
  /** The explorer before four doorways, one per theme. */
  protected readonly choosePicture = 'assets/home/choose-maze.jpg';
  /** The name typed on the story card. */
  protected readonly name = signal('');
  /** Set once Begin was pressed with a blank name. */
  protected readonly tried = signal(false);
  protected readonly nameOk = computed(() => this.name().trim().length > 0);
  /** The chapter card shown while its game starts. */
  protected readonly card = signal<Chapter | null>(null);
  /** A story under way that can be continued (not finished). */
  protected readonly resumable = computed(() => !!this.story.progress() && !this.story.complete());

  /** Begins a new story at chapter 1 (the name is required). */
  protected begin(): void {
    this.tried.set(true);
    if (!this.nameOk()) {
      return;
    }
    this.story.begin(this.name());
    this.play();
  }

  /** Continues the story under way at its current chapter (a new game for it). */
  protected resume(): void {
    this.play();
  }

  /** Shows the chapter's card, starts its game meanwhile, then opens the game page. */
  private play(): void {
    this.errors.clear();
    this.card.set(this.story.chapter());
    forkJoin([this.launcher.launch(), timer(CARD_MS)]).subscribe({
      next: ([id]) => void this.router.navigate(['/game', id]),
      error: () => this.card.set(null), // the banner shows the server's message (S10)
    });
  }

  protected openChoose(): void {
    this.story.quit(); // "choose a maze" plays ordinary games
    void this.router.navigate(['/play']);
  }
}
