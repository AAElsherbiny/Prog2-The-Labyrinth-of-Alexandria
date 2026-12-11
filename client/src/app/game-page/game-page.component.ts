import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SecretService } from '../achievements/secret.service';
import { SecretsComponent } from '../achievements/secrets.component';
import { ErrorService } from '../error.service';
import { GameStore } from '../game-store';
import { HudComponent } from '../hud/hud.component';
import { HeadingService } from '../maze-view/heading.service';
import { GameEndComponent } from '../story/game-end.component';
import { MazeViewComponent } from '../maze-view/maze-view.component';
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
  imports: [MazeViewComponent, ViewToggleComponent, HudComponent, SecretsComponent, GameEndComponent],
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
  /** Where the 3D camera looks; reads the arrows relative to it (TH17). */
  private readonly heading = inject(HeadingService);
  /** Story mode's secrets (EG2): knocks on a secret wall are not sent to the server. */
  private readonly secrets = inject(SecretService);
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
   * In 3D the arrows are relative to the camera: left and right only turn the view and send
   * nothing, up and down become the map direction ahead or behind. In 2D they are map directions.
   * The old error message is cleared first, so it does not outlive the action that caused it.
   * @param pressed the arrow the player pressed
   */
  move(pressed: Direction): void {
    const direction = this.view.mode() === '3d' ? this.heading.fromKey(pressed) : pressed;
    if (direction === null) return; // a turn: no request, no game turn used
    if (this.secrets.intercept(direction)) return; // a knock on a secret wall, or a secret card is open
    this.errors.clear();
    this.store.move(direction);
  }

  /** Returns to the start page; used when there is no game to show. */
  newGame(): void {
    this.router.navigate(['/']);
  }
}
