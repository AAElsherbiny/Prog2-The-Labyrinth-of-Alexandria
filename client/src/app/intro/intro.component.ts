import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, linkedSignal, output, signal, viewChild,
} from '@angular/core';

/** Where the intro film is expected (TH13). If it is missing, the text version plays. */
export const INTRO_VIDEO = 'assets/intro/intro.mp4';

/** The text version: lines of the story, each shown for its time in milliseconds. */
export const INTRO_LINES: readonly { text: string; ms: number }[] = [
  { text: 'Alexandria, 1900.', ms: 2600 },
  { text: 'A donkey cart crosses a quiet field above the old city…', ms: 3600 },
  { text: '…and the ground gives way.', ms: 3000 },
  { text: 'Far below, the catacombs of Kom el-Shoqafa wake after two thousand years.', ms: 4200 },
  { text: 'You take your lantern, and climb down after it.', ms: 3600 },
];

/**
 * The story's opening, shown full screen before the start page (TH13). It
 * plays the intro film if the client ships one; if not (or it fails to load),
 * a short text version of the same scene fades in line by line. Either way
 * it can be skipped at once with the button, Escape, Enter or Space, and it
 * emits `done` when it ends.
 *
 * Unless `autostart` is set, nothing plays until the player presses
 * "Start intro" on a title screen, so the film never starts on its own when
 * the site opens. Started by that click, the film may play with its sound on.
 */
@Component({
  selector: 'app-intro',
  template: `
    <div class="intro" role="dialog" aria-modal="true" aria-label="Intro">
      @if (!started()) {
        <div class="gate">
          <h1>The Labyrinth of Alexandria</h1>
          <button #begin type="button" class="start" (click)="start()">&#9654; Start intro</button>
        </div>
      } @else if (!fallback()) {
        <!-- Started by a click, so the browser lets it play with sound; the button mutes it. -->
        <video [src]="src" autoplay playsinline [muted]="muted()" (ended)="finish()" (error)="useText()"></video>
        <button type="button" class="sound" (click)="muted.set(!muted())" [attr.aria-pressed]="!muted()">
          {{ muted() ? 'Sound on' : 'Sound off' }}
        </button>
      } @else {
        <div class="story">
          <!-- One-item loop keyed by the line number, so each new line is a new element and fades in. -->
          @for (l of [lines[line()]]; track line()) {
            <p class="text">{{ l.text }}</p>
          }
        </div>
      }
      <button #skip type="button" class="skip" (click)="finish()">Skip intro ›</button>
    </div>`,
  styles: `
    :host { position: fixed; inset: 0; z-index: 100; background: #050302; color: #eadcc0; }
    .intro { position: absolute; inset: 0; display: grid; place-items: center; }
    video { width: 100%; height: 100%; object-fit: contain; background: #000; }
    .gate { display: grid; justify-items: center; gap: 28px; text-align: center; padding: 0 24px; }
    .gate h1 { margin: 0; font-family: var(--font-display, Cinzel, serif); font-weight: 700;
               font-size: clamp(28px, 5vw, 52px); letter-spacing: 0.06em; color: var(--brass-bright, #e8c27a);
               text-shadow: 0 0 40px rgba(240, 180, 90, 0.3); }
    .start { font-size: 20px; padding: 12px 30px; }
    .story { width: min(760px, 90vw); text-align: center; }
    .text { margin: 0; font-size: clamp(22px, 3.4vw, 34px); line-height: 1.45; font-style: italic;
            text-shadow: 0 0 30px rgba(240, 180, 90, 0.25); animation: line 0.9s ease-out both; }
    .skip { position: absolute; right: 24px; bottom: 24px; }
    .sound { position: absolute; left: 24px; bottom: 24px; }
    @keyframes line { from { opacity: 0; transform: translateY(8px); filter: blur(2px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .text { animation: none; } }`,
  host: { '(document:keydown)': 'onKey($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntroComponent {
  /** Play at once, without the "Start intro" screen (the player already asked, e.g. "Watch the intro again"). */
  readonly autostart = input(false);
  /** The intro ended or was skipped. */
  readonly done = output<void>();

  protected readonly src = INTRO_VIDEO;
  protected readonly lines = INTRO_LINES;
  /** True when there is no film and the text version plays. */
  protected readonly fallback = signal(false);
  /** The text line showing. */
  protected readonly line = signal(0);
  /** False while the "Start intro" screen shows. */
  protected readonly started = linkedSignal(() => this.autostart());
  /** Sound is on: the film only starts after a click, which browsers accept for sound. */
  protected readonly muted = signal(false);
  private readonly skip = viewChild.required<ElementRef<HTMLButtonElement>>('skip');
  private readonly begin = viewChild<ElementRef<HTMLButtonElement>>('begin');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ended = false;

  constructor() {
    afterNextRender(() => (this.begin() ?? this.skip()).nativeElement.focus());
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** The player pressed "Start intro": the film (or the text version) begins. */
  protected start(): void {
    this.started.set(true);
    this.skip().nativeElement.focus();
  }

  /** The film is missing or broken: play the text version instead. */
  protected useText(): void {
    if (this.fallback()) return;
    this.fallback.set(true);
    this.line.set(0);
    this.schedule();
  }

  /** Ends the intro (once). */
  protected finish(): void {
    if (this.ended) return;
    this.ended = true;
    clearTimeout(this.timer);
    this.done.emit();
  }

  /**
   * On the start screen Enter or Space starts the intro and Escape skips it;
   * once it plays, Escape, Enter or Space skips.
   *
   * @param e the key pressed anywhere on the page
   */
  protected onKey(e: KeyboardEvent): void {
    if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!this.started() && e.key !== 'Escape') {
      this.start();
    } else {
      this.finish();
    }
  }

  /** Shows the next line after the current one's time, then ends. */
  private schedule(): void {
    this.timer = setTimeout(() => {
      if (this.line() + 1 < this.lines.length) {
        this.line.update((n) => n + 1);
        this.schedule();
      } else {
        this.finish();
      }
    }, this.lines[this.line()].ms);
  }
}
