import { Injectable, signal } from '@angular/core';
import { Direction, GameStateDto } from '../models';
import { headingDegrees, startHeading, turned, worldDirection } from '../render/chase-controls';
import { toScene } from '../render/scene';

/**
 * Where the 3D camera looks, and how arrow keys are read in the 3D view
 * (DECISIONS TH17). View state only: the server never sees a heading.
 *
 * The game page asks {@link fromKey} what to send; the maze view passes the
 * heading to the renderer; the HUD can use {@link degrees} to turn its compass.
 */
@Injectable({ providedIn: 'root' })
export class HeadingService {
  private readonly headingSignal = signal<Direction>('DOWN');
  private gameId: string | null = null;
  private lastTurn = 0;

  /** The direction the camera looks. */
  readonly heading = this.headingSignal.asReadonly();

  /**
   * Reads an arrow key in the 3D view. Left and right turn the view and send
   * nothing; up and down step forward and back.
   *
   * @param pressed the arrow (or W/A/S/D) the player pressed, as the 2D view reads it
   * @returns the map direction to send to the server, or null if the key only turned the view
   */
  fromKey(pressed: Direction): Direction | null {
    if (pressed === 'LEFT' || pressed === 'RIGHT') {
      this.headingSignal.update((h) => turned(h, pressed));
      return null;
    }
    return worldDirection(this.heading(), pressed === 'UP' ? 'FORWARD' : 'BACK');
  }

  /**
   * Called with every state. Picks a fresh heading at the start of a game or
   * after a restart (same id, turn back to 0, C1), and otherwise keeps it.
   *
   * @param state the latest state from the server
   */
  follow(state: GameStateDto): void {
    const restarted = state.turn === 0 && this.lastTurn > 0;
    if (state.gameId !== this.gameId || restarted) {
      this.headingSignal.set(startHeading(toScene(state)));
    }
    this.gameId = state.gameId;
    this.lastTurn = state.turn;
  }

  /**
   * The heading as a compass angle (D9: 0 = east, 90 = north). The HUD can rotate
   * its arrow by {@code -(bearingDegrees - degrees() + 90)} so "up" means "ahead".
   *
   * @returns 0, 90, 180 or 270
   */
  degrees(): number {
    return headingDegrees(this.heading());
  }
}
