import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ViewMode } from '../theme/theme';
import { ViewSettingsService } from '../theme/view-settings.service';

/**
 * Two buttons, "2D" and "3D". Shown on the start screen and on the game page,
 * so the view can be changed at any time (TH4). The choice is remembered.
 */
@Component({
  selector: 'app-view-toggle',
  template: `
    <div class="view-toggle" role="group" aria-label="View">
      @for (option of options; track option.mode) {
        <button type="button" [attr.aria-pressed]="settings.mode() === option.mode" (click)="choose(option.mode)">
          {{ option.label }}
        </button>
      }
    </div>`,
  styles: `.view-toggle { display: inline-flex; gap: 6px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewToggleComponent {
  protected readonly settings = inject(ViewSettingsService);
  protected readonly options: { mode: ViewMode; label: string }[] = [
    { mode: '2d', label: '2D top-down' },
    { mode: '3d', label: '3D isometric' },
  ];

  /**
   * Switches the view.
   *
   * @param mode the view the player clicked
   */
  protected choose(mode: ViewMode): void {
    this.settings.setMode(mode);
  }
}
