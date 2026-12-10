import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ErrorService } from '../error.service';
import { GameApiService } from '../game-api.service';
import { GameStore } from '../game-store';
import { MazeSummaryDto, StartGameRequest } from '../models';
import { ViewToggleComponent } from '../view-toggle/view-toggle.component';

/**
 * The first screen: the player picks a name, a maze, a level and an optional seed, then starts.
 *
 * Maze and level lists come from the server (GET /api/mazes, GET /api/levels), so a new level
 * added on the server shows up here with no client change.
 *
 * Holds no game rules. It only checks that the form is filled in (input checking); the server
 * still validates the request and answers 400 if something is wrong.
 */
@Component({
  imports: [ViewToggleComponent],
  selector: 'app-start-screen',
  styleUrl: './start-screen.component.css',
  templateUrl: './start-screen.component.html',
})
export class StartScreenComponent {
  private api = inject(GameApiService);
  private store = inject(GameStore);
  private router = inject(Router);
  private errors = inject(ErrorService);

  /** The mazes offered in the dropdown; empty until the server answers. */
  readonly mazes = signal<MazeSummaryDto[]>([]);
  /** The level ids offered in the dropdown; empty until the server answers. */
  readonly levels = signal<string[]>([]);
  /**
   * Where the two lists are: 'loading' while waiting, 'ready' when both arrived, 'error' if
   * either request failed. The template shows a message for 'loading' and 'error'.
   */
  readonly loadStatus = signal<'loading' | 'ready' | 'error'>('loading');

  /** What the player has typed or chosen so far. */
  readonly playerName = signal('');
  readonly mazeId = signal('');
  readonly level = signal('');
  /** The seed as typed (text); blank means "let the server pick one". */
  readonly seedText = signal('');

  /** True when the seed box is empty or holds a whole number. */
  readonly seedValid = computed(() => {
    const text = this.seedText().trim();
    return text === '' || Number.isInteger(Number(text));
  });

  /** True once name, maze and level are filled and the seed (if any) is a number. */
  readonly canStart = computed(
    () =>
      this.playerName().trim() !== '' &&
      this.mazeId() !== '' &&
      this.level() !== '' &&
      this.seedValid(),
  );

  /** Pops up a message when the typed seed is not a whole number (called when the box loses focus). */
  checkSeed(): void {
    if (!this.seedValid()) this.errors.show('The seed must be a whole number.');
  }

  /** Display name for a level id; the ids stay as the server sends them. */
  levelLabel(id: string): string {
    return id === 'MEDIUM' ? 'INTERMEDIATE' : id;
  }

  constructor() {
    this.loadLists();
  }

  /**
   * Asks the server for the mazes and the levels together. Both must arrive for the form to be
   * usable. Called once on creation and again by the "Try again" button.
   */
  loadLists(): void {
    this.loadStatus.set('loading');
    forkJoin({ mazes: this.api.mazes(), levels: this.api.levels() }).subscribe({
      next: ({ mazes, levels }) => {
        this.mazes.set(mazes);
        this.levels.set(levels);
        this.loadStatus.set('ready');
      },
      error: () => {
        this.loadStatus.set('error');
        this.errors.show('Could not load the mazes and levels. Check that the server is running.');
      },
    });
  }

  /**
   * Builds the request from the form and asks the store to start the game.
   * When the server answers, the store calls back with the new game id and we open /game/:id.
   * Does nothing while the form is incomplete (the button is disabled too).
   */
  start(): void {
    if (!this.canStart()) return;

    const request: StartGameRequest = {
      playerName: this.playerName().trim(),
      mazeId: this.mazeId(),
      level: this.level(),
    };
    const seed = this.seedText().trim();
    if (seed !== '') request.seed = Number(seed);

    this.store.start(request, (id) => this.router.navigate(['/game', id]));
  }
}
