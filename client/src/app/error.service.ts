import { Injectable, signal } from '@angular/core';

/**
 * Holds the one error message the player should see right now.
 *
 * The HTTP error interceptor calls show() with the server's ErrorDto message (for example
 * "The game is already over" on a 409); the game page reads message() and displays it in a banner.
 * Holds no game rules: the text always comes from the server.
 */
@Injectable({ providedIn: 'root' })
export class ErrorService {
  /** The message to display, or null when there is nothing to report. */
  readonly message = signal<string | null>(null);

  /** @param text the message to show, replacing any previous one */
  show(text: string): void {
    this.message.set(text);
  }

  /** Hides the banner (called when the player takes a new action). */
  clear(): void {
    this.message.set(null);
  }
}
