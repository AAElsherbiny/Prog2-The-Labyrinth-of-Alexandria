import { Injectable, signal } from '@angular/core';

const KEY = 'labyrinth.introSeen';

/**
 * Whether the story's intro has been seen (TH13: it plays on the first visit
 * only; the start page has a link to watch it again). Remembered in the
 * browser; storage may be missing, in which case it plays once per page load.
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
      globalThis.localStorage?.setItem(KEY, '1');
    } catch {
      // no storage: it plays again next visit
    }
  }
}

function read(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
