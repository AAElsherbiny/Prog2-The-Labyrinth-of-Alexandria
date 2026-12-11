import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { FullscreenService } from './fullscreen.service';

/**
 * The "Full screen" / "Exit full screen" button (S14). It only says which one
 * was clicked; the page decides what goes full screen. Hidden when the browser
 * has no full screen.
 */
@Component({
  selector: 'app-fullscreen-button',
  template: `
    @if (fullscreen.supported) {
      <button type="button" [attr.aria-pressed]="fullscreen.active()" (click)="toggle.emit()"
              [title]="fullscreen.active() ? 'Exit full screen' : 'Full screen'">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (fullscreen.active()) {
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          } @else {
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          }
        </svg>
        {{ fullscreen.active() ? 'Exit full screen' : 'Full screen' }}
      </button>
    }`,
  styles: `
    :host { display: contents; }
    button { display: inline-flex; align-items: center; gap: 6px; }
    svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FullscreenButtonComponent {
  protected readonly fullscreen = inject(FullscreenService);
  /** The button was clicked: enter or leave full screen. */
  readonly toggle = output<void>();
}
