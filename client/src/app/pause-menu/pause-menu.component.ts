import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

/**
 * The pause menu (S13), opened with Escape while a game runs. It lies over the
 * maze like the end panel and reuses its look (`finish-panel.component.css`).
 * It decides nothing: the game page handles the three choices.
 *
 * - Resume closes the menu (Escape does too).
 * - Restart replays the same game (R9), as the end panel's Restart does.
 * - Main menu goes to the start page; a story stays under way, so "Continue"
 *   there brings the player back to the chapter.
 */
@Component({
  selector: 'app-pause-menu',
  template: `
    <div class="scrim" aria-hidden="true"></div>
    <section class="panel paused" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      @if (chapter(); as c) {
        <p class="eyebrow">{{ c }}</p>
      }
      <h2 id="pause-title">Paused</h2>
      <p class="line">The lantern waits for you.</p>
      <div class="actions column">
        <button #first type="button" class="primary" (click)="resume.emit()">Resume</button>
        <button type="button" (click)="restart.emit()">Restart</button>
        <button type="button" (click)="mainMenu.emit()">Main menu</button>
      </div>
    </section>`,
  styleUrls: ['../finish-panel/finish-panel.component.css'],
  styles: `
    .paused { --accent: var(--brass-bright); width: min(340px, 100%); }
    .column { flex-direction: column; align-items: stretch; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PauseMenuComponent {
  /** The story chapter being played ("Chapter II · …"), or null for an ordinary game. */
  readonly chapter = input<string | null>(null);
  /** Resume was clicked: close the menu. */
  readonly resume = output<void>();
  /** Restart was clicked: replay the same game. */
  readonly restart = output<void>();
  /** Main menu was clicked: go to the start page. */
  readonly mainMenu = output<void>();

  private readonly first = viewChild<ElementRef<HTMLButtonElement>>('first');

  constructor() {
    // Move focus into the menu so Enter, Tab and the arrows reach its buttons at once.
    afterNextRender(() => this.first()?.nativeElement.focus());
  }
}
