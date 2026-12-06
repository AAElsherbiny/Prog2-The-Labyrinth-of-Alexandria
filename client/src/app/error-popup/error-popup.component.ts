import { Component, DestroyRef, inject } from '@angular/core';
import { ErrorService } from '../error.service';

/**
 * Shows the current error message (from ErrorService) as a popup over the page.
 *
 * It closes when the player presses any key or clicks outside the box. The key press that closes
 * it is swallowed, so it does not also move the hero. Holds no game rules.
 */
@Component({
  selector: 'app-error-popup',
  styleUrl: './error-popup.component.css',
  templateUrl: './error-popup.component.html',
})
export class ErrorPopupComponent {
  readonly errors = inject(ErrorService);

  constructor() {
    // Capture phase: runs before the game page's own key handler.
    const onKey = (e: KeyboardEvent) => {
      if (this.errors.message() === null) return;
      e.preventDefault();
      e.stopPropagation();
      this.errors.clear();
    };
    document.addEventListener('keydown', onKey, true);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('keydown', onKey, true));
  }

  /** Closes the popup (backdrop click). */
  close(): void {
    this.errors.clear();
  }
}
