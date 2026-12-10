import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { GemIconComponent } from '../hud/gem-icon.component';
import { ThemeId, ViewMode } from '../theme/theme';
import { THEMES } from '../theme/theme-registry';
import { ViewSettingsService } from '../theme/view-settings.service';

/**
 * The preview picture of a theme: the entrance of a sample maze in that
 * theme, in the given view.
 *
 * @param id the theme
 * @param mode the view
 * @return the image's path under the client's public folder
 */
export function previewOf(id: ThemeId, mode: ViewMode): string {
  return `assets/themes/${id}/preview-${mode}.jpg`;
}

/**
 * The theme choice (NM1). Two looks:
 * - 'buttons' (default): one button per theme, for a toolbar.
 * - 'cards': one card per theme with a picture of a maze's entrance in that
 *   theme, in the view currently chosen (2D or 3D), its gem and tagline. A
 *   radio group, so arrow keys move between themes.
 * The list comes from THEMES, so a new theme appears here with no change to
 * this component (it needs its two preview pictures).
 */
@Component({
  selector: 'app-theme-picker',
  imports: [GemIconComponent],
  template: `
    @if (variant() === 'cards') {
      <div class="cards" role="radiogroup" aria-label="Theme">
        @for (theme of themes; track theme.id) {
          <label class="card" [class.on]="settings.theme().id === theme.id">
            <input type="radio" name="theme" [value]="theme.id" [checked]="settings.theme().id === theme.id"
                   (change)="choose(theme.id)" />
            <span class="picture">
              @if (!broken().has(theme.id + settings.mode())) {
                <img [src]="preview(theme.id)" [alt]="''" loading="lazy" (error)="markBroken(theme.id)" />
              }
            </span>
            <span class="caption">
              <app-gem-icon [theme]="theme" [size]="22" />
              <span class="text"><span class="name">{{ theme.title }}</span><span class="tag">{{ theme.tagline }}</span></span>
            </span>
          </label>
        }
      </div>
    } @else {
      <div class="theme-picker" role="group" aria-label="Theme">
        @for (theme of themes; track theme.id) {
          <button type="button" [attr.aria-pressed]="settings.theme().id === theme.id" [title]="theme.tagline"
                  (click)="choose(theme.id)">{{ theme.title }}</button>
        }
      </div>
    }`,
  styles: `
    .theme-picker { display: inline-flex; flex-wrap: wrap; gap: 6px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
    .card { position: relative; display: flex; flex-direction: column; border-radius: 10px; overflow: hidden; cursor: pointer;
            border: 1px solid var(--line, #5a4430); background: var(--panel-2, #1c140d);
            transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s; }
    .card:hover { border-color: var(--brass, #c9a45c); transform: translateY(-2px); }
    .card.on { border-color: var(--brass-bright, #f0d48e);
               box-shadow: 0 0 0 2px var(--brass, #c9a45c), 0 0 18px rgba(240, 190, 110, 0.25); }
    .card:has(input:focus-visible) { outline: 2px solid var(--brass-bright, #f0d48e); outline-offset: 3px; }
    input { position: absolute; opacity: 0; pointer-events: none; }
    .picture { display: block; aspect-ratio: 16 / 10; background:
                 radial-gradient(ellipse at 50% 60%, rgba(201, 164, 92, 0.18), transparent 70%), #120c08; }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .caption { display: flex; gap: 8px; align-items: center; padding: 8px 10px 10px; }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .name { font-family: var(--font-display, Cinzel, serif); font-size: 14px; color: var(--brass-bright, #f0d48e); }
    .tag { font-size: 12.5px; opacity: 0.75; line-height: 1.3; }
    @media (prefers-reduced-motion: reduce) { .card { transition: none; } .card:hover { transform: none; } }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemePickerComponent {
  /** 'buttons' for a toolbar, 'cards' for the "choose a maze" page. */
  readonly variant = input<'buttons' | 'cards'>('buttons');

  protected readonly settings = inject(ViewSettingsService);
  protected readonly themes = THEMES;
  /** Pictures that failed to load ("id+mode"): the card shows a plain dark panel instead. */
  protected readonly broken = signal(new Set<string>());

  /**
   * Switches the theme; the maze view rebuilds its renderer for it.
   *
   * @param id the theme the player clicked
   */
  protected choose(id: ThemeId): void {
    this.settings.setTheme(id);
  }

  /** The preview of a theme in the current view. */
  protected preview(id: ThemeId): string {
    return previewOf(id, this.settings.mode());
  }

  /** Remembers a missing picture so its card stops trying. */
  protected markBroken(id: ThemeId): void {
    this.broken.update((s) => new Set(s).add(id + this.settings.mode()));
  }
}
