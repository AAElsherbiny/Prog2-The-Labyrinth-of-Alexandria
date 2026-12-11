import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ACHIEVEMENTS } from './achievements';
import { AchievementIconComponent } from './achievement-icon.component';
import { AchievementService } from './achievement.service';

/**
 * The six achievements of story mode (EG5) as badges: unlocked ones lit with
 * what was done, locked ones dim with a hint. A "Reset achievements" link,
 * with a confirmation step, locks them all again (for a demo or a fresh run).
 */
@Component({
  selector: 'app-achievements-list',
  imports: [AchievementIconComponent],
  template: `
    <ul class="list">
      @for (a of all; track a.id) {
        @let on = service.unlocked().has(a.id);
        <li [class.on]="on">
          <app-achievement-icon [id]="a.id" [lit]="on" />
          <span class="words">
            <span class="title">{{ a.title }}</span>
            <span class="hint">{{ on ? a.done : a.hint }}</span>
          </span>
          <span class="sr-only">{{ on ? 'unlocked' : 'locked' }}</span>
        </li>
      }
    </ul>
    @if (service.count() > 0) {
      <div class="reset">
        @if (!confirming()) {
          <button type="button" class="link" (click)="confirming.set(true)">Reset achievements</button>
        } @else {
          <span role="alert">Lock all {{ service.count() }} again? This cannot be undone.</span>
          <button type="button" (click)="reset()">Reset</button>
          <button type="button" class="link" (click)="confirming.set(false)">Cancel</button>
        }
      </div>
    }`,
  styles: `
    .list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
    li { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; border: 1px solid #5a4430;
         background: #1c140d; }
    li.on { border-color: #f0d48e; background: #2a1e12; }
    .words { display: flex; flex-direction: column; min-width: 0; }
    .title { font-family: var(--font-display, Cinzel, serif); font-weight: 700; font-size: 15px; color: #8a7a60; }
    .on .title { color: #f0d48e; }
    .hint { font-size: 14px; font-style: italic; color: #6b5f4c; }
    .on .hint { color: #b3a284; }
    .reset { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-top: 14px; font-size: 14px;
             color: #b3a284; flex-wrap: wrap; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AchievementsListComponent {
  protected readonly service = inject(AchievementService);
  protected readonly all = ACHIEVEMENTS;
  /** True while asking "are you sure?". */
  protected readonly confirming = signal(false);

  /** Locks every achievement again, after the player confirmed. */
  protected reset(): void {
    this.service.reset();
    this.confirming.set(false);
  }
}
