import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { SecretService } from '../achievements/secret.service';
import { SecretsComponent } from '../achievements/secrets.component';
import { ErrorService } from '../error.service';
import { FullscreenButtonComponent } from '../fullscreen/fullscreen-button.component';
import { FullscreenService } from '../fullscreen/fullscreen.service';
import { GameStore } from '../game-store';
import { HudComponent } from '../hud/hud.component';
import { HeadingService } from '../maze-view/heading.service';
import { GameEndComponent } from '../story/game-end.component';
import { MazeViewComponent } from '../maze-view/maze-view.component';
import { PauseMenuComponent } from '../pause-menu/pause-menu.component';
import { ROMAN } from '../story/story-chapters';
import { StoryService } from '../story/story.service';
import { Direction } from '../models';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ViewToggleComponent } from '../view-toggle/view-toggle.component';

/**
 * The game screen. This is the "container" component: it is the only place that knows the store,
 * and it passes plain data down to the maze view and the HUD, which only draw what they are given.
 *
 * It turns key presses and button clicks into store.move(direction) and shows the end panel
 * (GameEndComponent) from the status the server sent. It holds no game rules: it never decides that a move is legal,
 * that a life was lost or that the game was won.
 */
@Component({
  imports: [MazeViewComponent, ViewToggleComponent, HudComponent, SecretsComponent, GameEndComponent, PauseMenuComponent,
            FullscreenButtonComponent],
  selector: 'app-game-page',
  styleUrl: './game-page.component.css',
  templateUrl: './game-page.component.html',
  // Listen to the whole window so the player does not have to click the board first.
  host: { '(window:keydown)': 'onKey($event)', '[class.fullscreen]': 'fullscreen.active()' },
})
export class GamePageComponent {
  readonly store = inject(GameStore);
  readonly errors = inject(ErrorService);
  /** The player's 2D/3D and theme choice; presentation only. */
  protected readonly view = inject(ViewSettingsService);
  /** Where the 3D camera looks; reads the arrows relative to it (TH17). */
  private readonly heading = inject(HeadingService);
  /** Story mode's secrets (EG2): knocks on a secret wall are not sent to the server. */
  private readonly secrets = inject(SecretService);
  private readonly story = inject(StoryService);
  private router = inject(Router);
  /** Full screen (S14): the whole game page fills the screen. */
  protected readonly fullscreen = inject(FullscreenService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** When the page last saw Escape, so leaving full screen with it does not toggle the menu twice. */
  private lastEscape = -Infinity;

  /** True while the pause menu is open (S13). Moves are not sent meanwhile. */
  readonly paused = signal(false);
  /** The story chapter shown at the top of the pause menu, or null for an ordinary game. */
  protected readonly chapterLabel = computed(() => {
    const state = this.store.state();
    const chapter = this.story.chapter();
    return state && chapter && this.story.owns(state.gameId)
      ? `Chapter ${ROMAN[chapter.number - 1]} · ${chapter.title}` : null;
  });

  /** Which key means which direction. Keys are lower-case so "D" with Caps Lock works too. */
  private keys: Record<string, Direction> = {
    arrowup: 'UP',
    arrowdown: 'DOWN',
    arrowleft: 'LEFT',
    arrowright: 'RIGHT',
    w: 'UP',
    s: 'DOWN',
    a: 'LEFT',
    d: 'RIGHT',
  };

  constructor() {
    // The page was opened (or reloaded) on /game/abc with nothing in memory: load that game.
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id');
    if (id && !this.store.state()) this.store.load(id);
    // In full screen the browser keeps Escape for itself and leaves full screen instead,
    // so the page never sees the key: open the pause menu then, as Escape would (S13).
    this.fullscreen.left$.pipe(takeUntilDestroyed()).subscribe(() => {
      // Some browsers do pass the Escape on as well: then it was already handled.
      if (performance.now() - this.lastEscape < 500) return;
      if (this.store.state()?.status === 'RUNNING' && !this.secrets.card()) this.paused.set(true);
    });
  }

  /** Handles every key press on the window. Keys that are not controls are left alone. */
  onKey(e: KeyboardEvent): void {
    // Browser shortcuts (Ctrl+D bookmark, Cmd+A ...) must keep working.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      this.togglePause(e);
      return;
    }
    if (this.paused()) return; // the menu is open: its buttons take Enter, Space and Tab
    const direction = this.keys[e.key.toLowerCase()];
    if (!direction) return;
    e.preventDefault(); // arrow keys must not scroll the page
    if (e.repeat) return; // holding a key must not flood the server with turns
    this.move(direction);
  }

  /**
   * Sends one move. Used by both the keyboard and the on-screen arrows.
   * In 3D the arrows are relative to the camera: left and right only turn the view and send
   * nothing, up and down become the map direction ahead or behind. In 2D they are map directions.
   * The old error message is cleared first, so it does not outlive the action that caused it.
   * @param pressed the arrow the player pressed
   */
  move(pressed: Direction): void {
    if (this.paused()) return;
    const direction = this.view.mode() === '3d' ? this.heading.fromKey(pressed) : pressed;
    if (direction === null) return; // a turn: no request, no game turn used
    if (this.secrets.intercept(direction)) return; // a knock on a secret wall, or a secret card is open
    this.errors.clear();
    this.store.move(direction);
  }

  /**
   * Escape opens the pause menu while the game runs, and closes it again.
   * It does nothing once the game is over (the end panel is showing) or while
   * a story secret's card is open.
   * @param e the Escape key press
   */
  private togglePause(e: KeyboardEvent): void {
    this.lastEscape = performance.now();
    if (this.paused()) {
      e.preventDefault();
      this.paused.set(false);
      return;
    }
    if (this.store.state()?.status !== 'RUNNING' || this.secrets.card()) return;
    e.preventDefault();
    this.paused.set(true);
  }

  /** Pause menu: Restart replays the same game (R9), as the end panel's Restart does. */
  restartFromPause(): void {
    this.paused.set(false);
    this.errors.clear();
    this.store.restart();
  }

  /** The full screen button: the whole game page enters or leaves full screen. */
  toggleFullscreen(): void {
    this.fullscreen.toggle(this.host.nativeElement);
  }

  /** Pause menu: Main menu goes to the start page; a story stays under way, so "Continue" there resumes it. */
  mainMenu(): void {
    this.paused.set(false);
    this.fullscreen.exit();
    this.router.navigate(['/']);
  }

  /** Returns to the start page; used when there is no game to show. */
  newGame(): void {
    this.router.navigate(['/']);
  }
}
