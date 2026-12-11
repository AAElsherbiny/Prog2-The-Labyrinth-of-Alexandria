import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, afterNextRender, effect, inject, input,
  output, signal, untracked, viewChild,
} from '@angular/core';
import { GameStateDto } from '../models';
import { BoardRenderer, createBoardRenderer } from '../render/board-renderer';
import { SecretService } from '../achievements/secret.service';
import { Scene, toScene } from '../render/scene';
import { ThemeDefinition, ViewMode } from '../theme/theme';
import { HeadingService } from './heading.service';

/**
 * How the maze view gets its renderer. Tests replace it with a fake, so the
 * component is tested without a canvas or WebGL.
 */
export const BOARD_RENDERER_FACTORY = new InjectionToken<typeof createBoardRenderer>('BOARD_RENDERER_FACTORY', {
  providedIn: 'root',
  factory: () => createBoardRenderer,
});

/**
 * Shows the maze in the chosen theme and view (2D or 3D). Presentational: it
 * receives the state as an input and draws it; it never calls the server and
 * decides no rule (D8). Replaces MazeBoardComponent on the game page.
 */
@Component({
  selector: 'app-maze-view',
  template: `<div #host class="maze-view"></div>
    @if (failed()) {
      <p class="status-message">{{ failed() }}</p>
    }`,
  styleUrl: './maze-view.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MazeViewComponent {
  /** The latest state from the server. */
  /** Story mode's secrets (EG1 to EG3): drawn here, decided in SecretService. */
  private readonly secrets = inject(SecretService);

  readonly state = input.required<GameStateDto>();
  /** The theme to draw. */
  readonly theme = input.required<ThemeDefinition>();
  /** '2d' or '3d'. */
  readonly mode = input.required<ViewMode>();
  /** Emits the view that could not start (for example 3D without WebGL), so the page can switch back to 2D. */
  readonly renderFailed = output<ViewMode>();

  /** A message shown when a view could not start. */
  protected readonly failed = signal<string | null>(null);

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly createRenderer = inject(BOARD_RENDERER_FACTORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly heading = inject(HeadingService);
  private readonly ready = signal(false);
  private renderer: BoardRenderer | null = null;
  /** Counts renderer requests, so a slow 3D load cannot replace a newer choice. */
  private generation = 0;

  constructor() {
    // The host element exists only after the first render.
    afterNextRender(() => {
      this.ready.set(true);
      const observer = new ResizeObserver(() => this.renderer?.resize());
      observer.observe(this.host().nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });

    // A new theme or view means a new renderer. untracked: the state is read
    // inside, but a new state alone must not rebuild the renderer.
    effect(() => {
      const mode = this.mode();
      const theme = this.theme();
      if (this.ready()) {
        untracked(() => void this.replaceRenderer(mode, theme));
      }
    });

    // A new state is only drawn by the current renderer. A new game (or a
    // restart) also gets a fresh camera heading.
    effect(() => {
      const state = this.state();
      untracked(() => {
        this.heading.follow(state);
        this.secrets.observe(state);
        this.renderer?.update(this.sceneOf(state));
      });
    });

    // A story secret found without a new state (knocks are not sent): redraw it.
    effect(() => {
      this.secrets.secret();
      untracked(() => this.renderer?.update(this.sceneOf(this.state())));
    });

    // Where the 3D camera looks (TH17); the 2D renderer ignores it.
    effect(() => {
      const heading = this.heading.heading();
      untracked(() => this.renderer?.setHeading(heading));
    });

    this.destroyRef.onDestroy(() => {
      this.generation++;
      this.renderer?.destroy();
      this.renderer = null;
    });
  }

  private async replaceRenderer(mode: ViewMode, theme: ThemeDefinition): Promise<void> {
    const mine = ++this.generation;
    this.renderer?.destroy();
    this.renderer = null;
    this.failed.set(null);
    try {
      const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const renderer = await this.createRenderer(mode, theme, { reducedMotion });
      if (mine !== this.generation) {
        return; // a newer choice was made while this one loaded
      }
      await renderer.mount(this.host().nativeElement);
      if (mine !== this.generation) {
        renderer.destroy();
        return;
      }
      this.renderer = renderer;
      renderer.setHeading(this.heading.heading());
      renderer.update(this.sceneOf(this.state()));
    } catch (error) {
      if (mine === this.generation) {
        console.error(`The ${mode} view could not start`, error);
        this.failed.set(mode === '3d' ? 'The 3D view is not available in this browser.' : 'The maze could not be drawn.');
        this.renderFailed.emit(mode);
      }
    }
  }

  /**
   * The scene for a state, with this chapter's secret when there is one.
   *
   * @param state the state as the server sent it
   * @return what the renderer draws
   */
  private sceneOf(state: GameStateDto): Scene {
    return { ...toScene(state), secret: this.secrets.secret() };
  }
}
