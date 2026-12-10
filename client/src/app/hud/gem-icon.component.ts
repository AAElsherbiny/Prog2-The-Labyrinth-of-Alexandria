import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core';
import { painterFor } from '../render/canvas2d/painter-registry';
import { ThemeDefinition } from '../theme/theme';

/**
 * The theme's gem as a small icon. It is drawn by the same painter that draws
 * gems on the 2D map, so the icon always matches the map in every theme, and a
 * new theme needs no extra icon.
 */
@Component({
  selector: 'app-gem-icon',
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styles: `:host { display: inline-block; flex: none; }
           canvas { display: block; width: 100%; height: 100%; }`,
  host: { '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GemIconComponent {
  /** Whose gem to draw. */
  readonly theme = input.required<ThemeDefinition>();
  /** Icon size in CSS pixels. */
  readonly size = input(28);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    afterRenderEffect(() => {
      const canvas = this.canvas().nativeElement;
      const size = this.size();
      const theme = this.theme();
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return; // no canvas (e.g. tests): the counter still shows
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      // The painter draws a gem for a map cell of side t; the gem is about half a
      // cell tall, so a cell of 1.7 icons fills the icon. Time 0, no motion: a still gem.
      const t = size * 1.7;
      painterFor(theme).gem(ctx, (size - t) / 2, (size - t) / 2, t, 0, false);
      // The map gem's glow is wider than the icon; fade the edges so it ends in a soft
      // circle instead of being cut off into a square.
      const fade = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
    });
  }
}
