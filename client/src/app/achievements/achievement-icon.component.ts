import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AchievementId } from './achievements';

/**
 * The round brass badge of an achievement: a book, a cartouche, a coin stack,
 * a lighthouse, a heart, or a "1". Dim while locked, lit once unlocked.
 */
@Component({
  selector: 'app-achievement-icon',
  template: `
    <svg viewBox="0 0 44 44" aria-hidden="true" [class.lit]="lit()">
      <circle cx="22" cy="22" r="20" class="disc" />
      @switch (id()) {
        @case ('knowledge') { <path d="M11,13 h10 q1,0 1,1 v17 h-11z M22,14 q0,-1 1,-1 h10 v18 h-11z" /> }
        @case ('honours') { <rect x="11" y="15" width="20" height="14" rx="7" /><path d="M34,16 v12" /> }
        @case ('stack-overflow') { <rect x="12" y="27" width="16" height="5" rx="2" /><rect x="14" y="21" width="16" height="5" rx="2" />
          <rect x="17" y="15" width="16" height="5" rx="2" /> }
        @case ('singleton') { <path d="M18,33 L20,15 H24 L26,33 Z M17,11 h10 M22,6 v5" /> }
        @case ('untouched') { <path d="M22,32 s-10,-6 -10,-12 a5,5 0 0 1 10,-2 a5,5 0 0 1 10,2 c0,6 -10,12 -10,12z" /> }
        @case ('off-by-one') { <text x="22" y="28.5" text-anchor="middle">1</text> }
      }
    </svg>`,
  styles: `
    :host { display: inline-flex; }
    svg { width: 44px; height: 44px; fill: none; stroke: #7d6340; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
    .disc { fill: #1a120a; stroke: #6b5232; }
    text { fill: #7d6340; stroke: none; font-family: var(--font-display, Cinzel, serif); font-weight: 700; font-size: 17px; }
    .lit { stroke: #f0d48e; }
    .lit .disc { fill: #3a2a18; stroke: #f0d48e; }
    .lit text { fill: #f0d48e; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AchievementIconComponent {
  /** Which achievement. */
  readonly id = input.required<AchievementId>();
  /** True once unlocked. */
  readonly lit = input(false);
}
