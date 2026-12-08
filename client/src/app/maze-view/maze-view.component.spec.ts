import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Direction } from '../models';
import { BoardRenderer } from '../render/board-renderer';
import { Scene } from '../render/scene';
import { stateFrom } from '../render/testing/state-builder';
import { CATACOMBS } from '../theme/themes/catacombs.theme';
import { HeadingService } from './heading.service';
import { BOARD_RENDERER_FACTORY, MazeViewComponent } from './maze-view.component';

/** Records what the component asks of its renderer. */
class FakeRenderer implements BoardRenderer {
  mounted: HTMLElement | null = null;
  scenes: Scene[] = [];
  destroyed = false;
  headings: Direction[] = [];
  constructor(readonly mode: string, private readonly failMount = false) {}
  async mount(host: HTMLElement): Promise<void> {
    if (this.failMount) throw new Error('no WebGL');
    this.mounted = host;
  }
  update(scene: Scene): void { this.scenes.push(scene); }
  setHeading(heading: Direction): void { this.headings.push(heading); }
  resize(): void { /* nothing to measure */ }
  destroy(): void { this.destroyed = true; }
}

const MAP = ['#####', '#S..#', '#..E#', '#####'];

describe('MazeViewComponent', () => {
  let made: FakeRenderer[];
  let failMode: string | null;
  let fixture: ComponentFixture<MazeViewComponent>;

  /** Lets the async renderer creation and mounting finish. */
  const settle = async () => {
    for (let i = 0; i < 5; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await Promise.resolve();
    }
  };

  beforeEach(async () => {
    made = [];
    failMode = null;
    globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as never;
    TestBed.configureTestingModule({
      providers: [{
        provide: BOARD_RENDERER_FACTORY,
        useValue: async (mode: string) => {
          const r = new FakeRenderer(mode, mode === failMode);
          made.push(r);
          return r;
        },
      }],
    });
    fixture = TestBed.createComponent(MazeViewComponent);
    fixture.componentRef.setInput('state', stateFrom(MAP, { x: 1, y: 1 }));
    fixture.componentRef.setInput('theme', CATACOMBS);
    fixture.componentRef.setInput('mode', '2d');
    await settle();
  });

  it('mounts a 2D renderer in its host and draws the first state', () => {
    expect(made).toHaveLength(1);
    expect(made[0].mode).toBe('2d');
    expect(made[0].mounted?.classList.contains('maze-view')).toBe(true);
    expect(made[0].scenes.at(-1)?.hero).toEqual({ x: 1, y: 1 });
  });

  it('passes each new state to the same renderer without rebuilding it', async () => {
    fixture.componentRef.setInput('state', stateFrom(MAP, { x: 2, y: 1 }));
    await settle();
    expect(made).toHaveLength(1);
    expect(made[0].scenes.at(-1)?.hero).toEqual({ x: 2, y: 1 });
  });

  it('replaces the renderer when the view changes, destroying the old one', async () => {
    fixture.componentRef.setInput('mode', '3d');
    await settle();
    expect(made.map((r) => r.mode)).toEqual(['2d', '3d']);
    expect(made[0].destroyed).toBe(true);
    expect(made[1].scenes.at(-1)?.hero).toEqual({ x: 1, y: 1 });
  });

  it('reports a view that cannot start and shows a message', async () => {
    const failed = vi.fn();
    fixture.componentInstance.renderFailed.subscribe(failed);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    failMode = '3d';
    fixture.componentRef.setInput('mode', '3d');
    await settle();
    expect(failed).toHaveBeenCalledWith('3d');
    expect(fixture.nativeElement.textContent).toContain('3D view is not available');
  });

  it('gives the renderer the heading at once and again whenever it changes', async () => {
    // MAP is open below the entrance, so the game starts facing DOWN (south)
    expect(made[0].headings.at(-1)).toBe('DOWN');
    TestBed.inject(HeadingService).fromKey('LEFT'); // facing south, your left is east
    await settle();
    expect(made[0].headings.at(-1)).toBe('RIGHT');
  });

  it('destroys its renderer when the component goes away', () => {
    fixture.destroy();
    expect(made[0].destroyed).toBe(true);
  });
});
