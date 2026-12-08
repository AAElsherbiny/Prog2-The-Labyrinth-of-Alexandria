import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ErrorService } from '../error.service';
import { GameStore } from '../game-store';
import { HudComponent } from '../hud/hud.component';
import { MazeViewComponent } from '../maze-view/maze-view.component';
import { Direction } from '../models';
import { ViewSettingsService } from '../theme/view-settings.service';
import { ViewToggleComponent } from '../view-toggle/view-toggle.component';

/**
 * The game screen. This is the "container" component: it is the only place that knows the store,
 * and it passes plain data down to the maze view and the HUD, which only draw what they are given.
 *
 * It turns key presses and button clicks into store.move(direction) and shows the end screen
 * from the status the server sent. It holds no game rules: it never decides that a move is legal,
 * that a life was lost or that the game was won.
 */
@Component({
  imports: [MazeViewComponent, ViewToggleComponent, HudComponent],
  selector: 'app-game-page',
  styleUrl: './game-page.component.css',
  templateUrl: './game-page.component.html',
  // Listen to the whole window so the player does not have to click the board first.
  host: { '(window:keydown)': 'onKey($event)' },
})
export class GamePageComponent {
  readonly store = inject(GameStore);
  readonly errors = inject(ErrorService);
  /** The player's 2D/3D and theme choice; presentation only. */
  protected readonly view = inject(ViewSettingsService);
  private router = inject(Router);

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
  }

  /** Handles every key press on the window. Keys that are not controls are left alone. */
  onKey(e: KeyboardEvent): void {
    // Browser shortcuts (Ctrl+D bookmark, Cmd+A ...) must keep working.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const direction = this.keys[e.key.toLowerCase()];
    if (!direction) return;
    e.preventDefault(); // arrow keys must not scroll the page
    if (e.repeat) return; // holding a key must not flood the server with turns
    this.move(direction);
  }

  /**
   * Sends one move. Used by both the keyboard and the on-screen arrows.
   * The old error message is cleared first, so it does not outlive the action that caused it.
   * @param direction the direction the player chose
   */
  move(direction: Direction): void {
    this.errors.clear();
    this.store.move(direction);
  }

  /** Leaves the finished game and returns to the start screen. */
  newGame(): void {
    this.router.navigate(['/']);
  }
}
