import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * The browser's full screen (S14), as signals. Presentation only: it changes
 * nothing in the game.
 *
 * `left$` fires when the browser leaves full screen on its own, most often
 * because the player pressed Escape: browsers keep that key for themselves in
 * full screen, so the page never sees it. The game page opens the pause menu
 * then, so Escape still pauses (S13).
 */
@Injectable({ providedIn: 'root' })
export class FullscreenService {
  /** False when the browser does not allow full screen (the buttons are hidden). */
  readonly supported = !!globalThis.document?.fullscreenEnabled;
  /** True while the page is in full screen. */
  readonly active = signal(!!globalThis.document?.fullscreenElement);
  /** The browser left full screen without `exit()` being called (Escape, F11, …). */
  readonly left$ = new Subject<void>();

  private leaving = false;

  constructor() {
    const doc = globalThis.document;
    if (!doc) return;
    const onChange = () => {
      const now = !!doc.fullscreenElement;
      const wasActive = this.active();
      this.active.set(now);
      if (wasActive && !now && !this.leaving) this.left$.next();
      if (!now) this.leaving = false;
    };
    doc.addEventListener('fullscreenchange', onChange);
    inject(DestroyRef).onDestroy(() => doc.removeEventListener('fullscreenchange', onChange));
  }

  /**
   * Shows the element full screen. Must run from a click or a key press (browser rule).
   *
   * @param element what fills the screen
   */
  enter(element: HTMLElement): void {
    if (!this.supported || this.active()) return;
    element.requestFullscreen().catch(() => undefined); // refused: stay as we are
  }

  /** Leaves full screen. */
  exit(): void {
    if (!this.active()) return;
    this.leaving = true;
    globalThis.document.exitFullscreen().catch(() => (this.leaving = false));
  }

  /**
   * Enters or leaves full screen.
   *
   * @param element what fills the screen when entering
   */
  toggle(element: HTMLElement): void {
    if (this.active()) {
      this.exit();
    } else {
      this.enter(element);
    }
  }
}
