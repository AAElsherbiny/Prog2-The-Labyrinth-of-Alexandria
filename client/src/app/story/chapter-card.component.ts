import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ROMAN, Chapter } from './story-chapters';

/**
 * The short title card between chapters (ST6), and before the first: "Chapter
 * II", the chapter's name and one line of story, fading in over the dark,
 * while the next game starts behind it. Purely visual; whoever shows it
 * decides when it goes.
 */
@Component({
  selector: 'app-chapter-card',
  template: `
    <div class="card" role="status" aria-live="polite">
      <p class="number">Chapter {{ roman() }}</p>
      <h2>{{ chapter().title }}</h2>
      <p class="rule" aria-hidden="true"><span></span>✦<span></span></p>
      <p class="line">{{ chapter().line }}</p>
      @if (waiting()) {
        <p class="wait">Lighting the lantern…</p>
      }
    </div>`,
  styles: `
    :host { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 24px;
            background: radial-gradient(ellipse at 50% 60%, #2a1c10 0%, #0b0705 70%); color: #eadcc0;
            animation: fade 0.6s ease-out both; }
    .card { max-width: 640px; text-align: center; animation: rise 1.2s ease-out 0.2s both; }
    .number { margin: 0; font-family: var(--font-display, Cinzel, serif); letter-spacing: 0.3em; text-transform: uppercase;
              font-size: 14px; color: #c9a45c; }
    h2 { margin: 8px 0 6px; font-family: var(--font-display, Cinzel, serif); font-size: clamp(30px, 6vw, 52px);
         font-weight: 700; color: #f0d48e; text-shadow: 0 0 24px rgba(240, 180, 90, 0.35); }
    .rule { display: flex; align-items: center; justify-content: center; gap: 12px; color: #c9a45c; margin: 0 0 14px; }
    .rule span { width: 90px; height: 1px; background: linear-gradient(90deg, transparent, #c9a45c, transparent); }
    .line { margin: 0; font-size: 20px; font-style: italic; line-height: 1.5; }
    .wait { margin-top: 26px; font-size: 14px; opacity: 0.6; }
    @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { :host, .card { animation: none; } }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChapterCardComponent {
  /** The chapter about to begin. */
  readonly chapter = input.required<Chapter>();
  /** True while its game is still being started (shows a quiet line). */
  readonly waiting = input(false);

  protected readonly roman = computed(() => ROMAN[this.chapter().number - 1]);
}
