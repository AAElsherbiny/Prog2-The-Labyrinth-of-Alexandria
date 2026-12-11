import { Injectable, signal } from '@angular/core';

const KEY = 'labyrinth.introSeen';

/**
 * Whether the story's intro has been seen in this tab (TH13: its "Start intro"
 * screen opens each time the site is opened, once per tab; the start page has a
 * link to watch it again, which plays it at once). Remembered in sessionStorage,
 * so moving between pages or reloading does not bring it back, but a new tab or
 * a new browser session does. If storage is missing it shows once per page load.
 */
@Injectable({ providedIn: 'root' })
export class IntroService {
  private readonly seenSignal = signal(read());

  /** True once the intro was watched or skipped. */
  readonly seen = this.seenSignal.asReadonly();
  /** True while the intro is showing. */
  readonly playing = signal(!this.seenSignal());

  /** Shows the intro again (the "Watch the intro" link). */
  replay(): void {
    this.playing.set(true);
  }

  /** The intro ended or was skipped. */
  done(): void {
    this.playing.set(false);
    this.seenSignal.set(true);
    try {
      globalThis.sessionStorage?.setItem(KEY, '1');
    } catch {
      // no storage: it shows again on the next page load
    }
  }
}

function read(): boolean {
  try {
    return globalThis.sessionStorage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
