import { Direction, PositionDto } from '../../models';
import { ThemeDefinition } from '../../theme/theme';
import { alpha } from '../color';
import { BoardRenderer, RendererOptions } from '../board-renderer';
import { HeroMotion, HeroPose } from '../hero-motion';
import { SPRITE_ROW, Scene, SceneCell } from '../scene';
import { facingOf } from '../enemy-facing';
import { painterFor } from './painter-registry';
import { glow } from './glow';
import { drawUnderwater } from './underwater';
import { TilePainter } from './tile-painter';

/** Size of one frame in the cleaned sprite sheets (5 columns x 4 rows). */
const FRAME = 128;
/** Cell size limits in CSS pixels. Below MIN the camera follows the hero instead. */
const MIN_TILE = 40;
const MAX_TILE = 72;
const STEP_MS = 170;

/** Camera lean towards a landmark (TH12): full within LEAN_NEAR cells of it, none beyond LEAN_FAR. */
const LEAN_NEAR = 6;
const LEAN_FAR = 14;

/**
 * The 2D top-down view (3/4 perspective), drawn on one canvas.
 *
 * Each frame: the cached terrain, the animated terrain (lamps, glows), gems,
 * characters sorted by row, then the darkness with a round hole where the
 * lantern shines. Terrain is repainted only when the known cells change, i.e.
 * at most once per turn.
 */
export class CanvasRenderer implements BoardRenderer {
  private readonly painter: TilePainter;
  private readonly hero: HeroMotion;
  private host: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private readonly terrain = document.createElement('canvas');
  private readonly shade = document.createElement('canvas');
  private heroSheet: HTMLImageElement | null = null;
  private enemySheet: HTMLImageElement | null = null;
  private scene: Scene | null = null;
  private previousEnemies: PositionDto[] = [];
  private enemyFacing: Direction[] = [];
  private terrainKey = '';
  private tile = MAX_TILE;
  private viewW = 0;
  private viewH = 0;
  private dpr = 1;
  private frameId = 0;
  private readonly startedAt = performance.now();

  /**
   * @param theme the theme to draw
   * @param options shared renderer options
   */
  constructor(private readonly theme: ThemeDefinition, private readonly options: RendererOptions) {
    this.painter = painterFor(theme);
    this.hero = new HeroMotion(options.reducedMotion ? 0 : STEP_MS);
  }

  async mount(host: HTMLElement): Promise<void> {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'maze-canvas';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', `${this.theme.title}, top-down view`);
    host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    [this.heroSheet, this.enemySheet] = await Promise.all([
      loadImage(this.theme.hero.sprite),
      loadImage(this.theme.enemy.sprite),
    ]);
    this.resize();
    this.frameId = requestAnimationFrame(this.frame);
  }

  update(scene: Scene): void {
    this.enemyFacing = facingOf(scene.enemies, this.previousEnemies, this.enemyFacing);
    this.previousEnemies = scene.enemies;
    this.hero.moveTo(scene.hero, performance.now());
    const sizeChanged = !this.scene || this.scene.width !== scene.width || this.scene.height !== scene.height;
    this.scene = scene;
    if (sizeChanged) {
      this.resize(); // the cell size depends on the maze size
    }
  }

  setHeading(): void {
    // The 2D view always shows the map with north up; the heading changes nothing here.
  }

  resize(): void {
    if (!this.host || !this.canvas) {
      return;
    }
    this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    this.viewW = Math.max(1, this.host.clientWidth);
    this.viewH = Math.max(1, this.host.clientHeight);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.shade.width = this.canvas.width;
    this.shade.height = this.canvas.height;
    if (this.scene) {
      const fit = Math.floor(Math.min(this.viewW / this.scene.width, this.viewH / this.scene.height));
      this.tile = Math.max(MIN_TILE, Math.min(MAX_TILE, fit));
    }
    this.terrainKey = ''; // force a repaint at the new size
  }

  destroy(): void {
    cancelAnimationFrame(this.frameId);
    this.canvas?.remove();
    this.canvas = null;
    this.ctx = null;
    this.host = null;
  }

  /** One animation frame. An arrow function so requestAnimationFrame keeps `this`. */
  private readonly frame = (now: number): void => {
    this.frameId = requestAnimationFrame(this.frame);
    const ctx = this.ctx;
    const scene = this.scene;
    if (!ctx || !scene) {
      return;
    }
    this.paintTerrainIfChanged(scene);
    const t = this.tile;
    const time = now - this.startedAt;
    const motion = !this.options.reducedMotion;
    const pose = this.hero.poseAt(now);
    const cam = this.camera(scene, pose);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.theme.palette.background;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(this.terrain, 0, 0, scene.width * t, scene.height * t);

    for (const cell of this.cellsInView(scene, cam)) {
      this.painter.animated(ctx, cell, cell.x * t, cell.y * t, t, scene, time, motion);
    }
    for (const g of scene.gems) {
      this.painter.gem(ctx, g.x * t, g.y * t, t, time, motion);
    }
    this.drawCharacters(ctx, scene, pose, time, motion);
    if (this.theme.atmosphere) {
      drawUnderwater(ctx, scene, cam, { x: (pose.x + 0.5) * t, y: (pose.y + 0.5) * t }, t,
        this.viewW, this.viewH, time, motion, this.theme);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawDarkness(ctx, scene, pose, cam, time, motion);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.translate(-cam.x, -cam.y);
    // Something outside the maze with its own light (the lighthouse, TH12): over the darkness.
    this.painter.landmark?.(scene)?.draw(ctx, t, time, motion, { x: cam.x, y: cam.y, w: this.viewW, h: this.viewH });
    this.drawLantern(ctx, pose, time, motion);
    if (this.theme.atmosphere) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = this.theme.atmosphere.tint; // the water over everything
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  };

  /**
   * Repaints the terrain cache when a cell appeared or the cell size changed.
   * Lit or not does not matter here: the darkness layer handles that per frame.
   */
  private paintTerrainIfChanged(scene: Scene): void {
    const s = scene.secret;
    const key = `${this.tile}|${scene.width}x${scene.height}|${s ? `${s.kind}${s.x},${s.y}${s.found}` : ''}|`
      + scene.cells.map((c) => (c ? c.type[0] + c.type[1] : '..')).join('');
    if (key === this.terrainKey) {
      return;
    }
    this.terrainKey = key;
    const t = this.tile;
    this.terrain.width = Math.round(scene.width * t * this.dpr);
    this.terrain.height = Math.round(scene.height * t * this.dpr);
    const ctx = this.terrain.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.theme.palette.background;
    ctx.fillRect(0, 0, scene.width * t, scene.height * t);
    for (const cell of scene.cells) {
      if (!cell) {
        continue; // hidden: stays black
      }
      const px = cell.x * t;
      const py = cell.y * t;
      switch (cell.type) {
        case 'WALL': this.painter.wall(ctx, cell, px, py, t, scene); break;
        case 'WELL': this.painter.well(ctx, cell, px, py, t, scene); break;
        case 'LOOPHOLE': this.painter.loophole(ctx, cell, px, py, t, scene); break;
        case 'ENTRANCE': this.painter.entrance(ctx, cell, px, py, t, scene); break;
        case 'EXIT': this.painter.exit(ctx, cell, px, py, t, scene); break;
        default: this.painter.floor(ctx, cell, px, py, t, scene);
      }
      if (s && s.x === cell.x && s.y === cell.y) {
        this.painter.secret?.(ctx, s, cell, px, py, t, scene);
      }
    }
  }

  /**
   * Draws enemies and the hero, lower rows last so they stand in front.
   * Sprites are taller than a cell; their feet sit near the bottom of their cell.
   */
  private drawCharacters(ctx: CanvasRenderingContext2D, scene: Scene, pose: HeroPose, time: number,
                         motion: boolean): void {
    const t = this.tile;
    type Figure = { y: number; draw: () => void };
    // Underwater, everyone floats a little above the sand and bobs, and the
    // swimmers keep moving their fins or hair even when they stay in place.
    const water = !!this.theme.atmosphere;
    const float = (phase: number) => this.float(phase, time, motion);
    // A glowing enemy (the ghost) floats, drifts through its frames and glows faintly.
    const art = this.theme.enemy;
    const spectral = !!art.glow;
    const figures: Figure[] = scene.enemies.map((e, i) => ({
      y: e.y,
      draw: () => {
        const sway = motion ? Math.sin(time / 300 + i * 1.7) * t * 0.015 : 0;
        const row = SPRITE_ROW[this.enemyFacing[i] ?? 'DOWN'];
        const col = (water || spectral) && motion ? 1 + Math.floor(time / 240 + i) % 4 : 0;
        const hover = spectral ? -t * 0.12 + (motion ? Math.sin(time / 600 + i * 2.1) * t * 0.06 : 0) : 0;
        if (art.glow) {
          const pulse = motion ? 0.85 + 0.15 * Math.sin(time / 700 + i) : 1;
          glow(ctx, (e.x + 0.5) * t, (e.y + 0.3) * t + hover, t * 1.1, art.glow, 0.22 * pulse);
        }
        ctx.save();
        ctx.globalAlpha = art.opacity ?? 1;
        this.sprite(ctx, this.enemySheet, col, row, e.x, e.y, 1.55, sway + float(i * 2.1) + hover, water || spectral);
        ctx.restore();
      },
    }));
    figures.push({
      y: pose.y,
      draw: () => {
        let col = pose.moving ? 1 + Math.floor(pose.progress * 4) % 4 : 0;
        if (this.theme.heroMotion === 'swim' && motion) {
          col = 1 + Math.floor(time / (pose.moving ? 110 : 220)) % 4; // always kicking
        }
        this.sprite(ctx, this.heroSheet, col, SPRITE_ROW[pose.facing], pose.x, pose.y, 1.4, float(0), water);
      },
    });
    figures.sort((a, b) => a.y - b.y).forEach((f) => f.draw());
  }

  /**
   * Draws one sprite-sheet frame, feet on the cell, with a soft shadow under it
   * (fainter when the figure floats).
   */
  private sprite(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement | null, col: number, row: number,
                 x: number, y: number, scale: number, dy: number, floating = false): void {
    if (!sheet) {
      return;
    }
    const t = this.tile;
    const size = t * scale;
    const cx = (x + 0.5) * t;
    const feet = (y + 0.9) * t;
    ctx.fillStyle = floating ? 'rgba(0, 0, 0, 0.18)' : 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, feet - t * 0.03, t * 0.24, t * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sheet, col * FRAME, row * FRAME, FRAME, FRAME,
      cx - size / 2, feet - size * (124 / FRAME) + dy, size, size);
  }

  /**
   * The fog's look: everything known but not lit is shaded; the lantern cuts a
   * round hole whose radius comes from the cells the server marked VISIBLE.
   * Which cells are visible is the server's decision (F1); this only draws it.
   */
  private drawDarkness(ctx: CanvasRenderingContext2D, scene: Scene, pose: HeroPose, cam: { x: number; y: number },
                       time: number, motion: boolean): void {
    const s = this.shade.getContext('2d');
    if (!s) {
      return;
    }
    const d = this.dpr;
    const t = this.tile;
    const flicker = motion ? 1 + 0.025 * Math.sin(time / 70) * Math.sin(time / 23) : 1;
    const r = (scene.lanternRadius + 0.55) * t * d * flicker;
    const hx = ((pose.x + 0.5) * t - cam.x) * d;
    const hy = ((pose.y + 0.5) * t - cam.y) * d;
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, this.shade.width, this.shade.height);
    s.fillStyle = this.theme.palette.shade;
    s.fillRect(0, 0, this.shade.width, this.shade.height);
    s.globalCompositeOperation = 'destination-out';
    const hole = s.createRadialGradient(hx, hy, 0, hx, hy, r);
    hole.addColorStop(0, 'rgba(0,0,0,1)');
    hole.addColorStop(0.55, 'rgba(0,0,0,0.88)');
    hole.addColorStop(0.85, 'rgba(0,0,0,0.5)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = hole;
    s.fillRect(hx - r, hy - r, r * 2, r * 2);
    ctx.drawImage(this.shade, 0, 0);
    // Warm light on top of what the lantern reaches.
    glow(ctx, hx, hy, r, this.theme.palette.lanternGlow, 0.26);
  }

  /**
   * How far a figure floats above the sand underwater (TH11): a little up,
   * bobbing gently; 0 on dry themes.
   *
   * @param phase offsets the bob so figures do not move in step
   */
  private float(phase: number, time: number, motion: boolean): number {
    if (!this.theme.atmosphere) {
      return 0;
    }
    return -this.tile * 0.1 + (motion ? Math.sin(time / 520 + phase) * this.tile * 0.05 : 0);
  }

  /** The lantern in the hero's hand: brass cap and base, glowing amber glass. */
  private drawLantern(ctx: CanvasRenderingContext2D, pose: HeroPose, time: number, motion: boolean): void {
    const t = this.tile;
    const p = this.theme.palette;
    const hand: Record<Direction, [number, number]> = {
      DOWN: [0.27, -0.12], UP: [-0.25, -0.2], LEFT: [-0.22, -0.14], RIGHT: [0.22, -0.14],
    };
    const [ox, oy] = hand[pose.facing];
    const swing = motion && pose.moving ? Math.sin(pose.progress * Math.PI * 2) * t * 0.02 : 0;
    const x = (pose.x + 0.5 + ox) * t + swing;
    const y = (pose.y + 0.5 + oy) * t + this.float(0, time, motion); // a swimmer's lantern bobs with him
    const s = t * 0.09;
    const flame = motion ? 0.9 + 0.1 * Math.sin(time / 60) : 1;
    glow(ctx, x, y, t * 0.55 * flame, p.lantern, 0.55);
    const glass = ctx.createRadialGradient(x, y, 0, x, y, s);
    glass.addColorStop(0, '#fff4d6');
    glass.addColorStop(0.6, p.lantern);
    glass.addColorStop(1, alpha(p.lanternGlow, 0.9));
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.75, s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4320';
    ctx.fillRect(x - s * 0.7, y - s * 1.35, s * 1.4, s * 0.4); // cap
    ctx.fillRect(x - s * 0.8, y + s * 0.85, s * 1.6, s * 0.35); // base
    ctx.strokeStyle = '#6b4320';
    ctx.lineWidth = Math.max(1, t * 0.012);
    ctx.beginPath();
    ctx.arc(x, y - s * 1.35, s * 0.6, Math.PI, 0); // handle
    ctx.stroke();
  }

  /** Top-left of the view in maze pixels: centred if the maze fits, else following the hero. */
  private camera(scene: Scene, pose: HeroPose): { x: number; y: number } {
    const t = this.tile;
    // The area the camera may show: the maze, and a landmark beside it if the theme has one.
    const mark = this.painter.landmark?.(scene)?.bounds;
    const x0 = Math.min(0, mark?.x0 ?? 0) * t;
    const y0 = Math.min(0, mark?.y0 ?? 0) * t;
    const x1 = Math.max(scene.width, mark?.x1 ?? 0) * t;
    const y1 = Math.max(scene.height, mark?.y1 ?? 0) * t;
    // Near the landmark the camera leans towards it (up to 40 % of the way when
    // the hero is within LEAN_NEAR cells, fading out by LEAN_FAR), so the tower
    // comes into view by the entrance without being chased off screen.
    let lookX = (pose.x + 0.5) * t;
    let lookY = (pose.y + 0.5) * t;
    if (mark) {
      const dx = ((mark.x0 + mark.x1) / 2) * t - lookX;
      const dy = ((mark.y0 + mark.y1) / 2) * t - lookY;
      const d = Math.hypot(dx, dy) / t;
      const lean = 0.4 * Math.min(1, Math.max(0, (LEAN_FAR - d) / (LEAN_FAR - LEAN_NEAR)));
      lookX += dx * lean;
      lookY += dy * lean;
    }
    // Centred when it all fits; otherwise following the hero, never past the area's edges.
    const axis = (min: number, max: number, view: number, look: number) =>
      max - min <= view ? min - (view - (max - min)) / 2 : Math.min(max - view, Math.max(min, look - view / 2));
    return {
      x: axis(x0, x1, this.viewW, lookX),
      y: axis(y0, y1, this.viewH, lookY),
    };
  }

  /** Known cells inside the view, so big mazes do not animate off-screen cells. */
  private *cellsInView(scene: Scene, cam: { x: number; y: number }): Iterable<SceneCell> {
    const t = this.tile;
    const x0 = Math.max(0, Math.floor(cam.x / t) - 1);
    const y0 = Math.max(0, Math.floor(cam.y / t) - 1);
    const x1 = Math.min(scene.width - 1, Math.ceil((cam.x + this.viewW) / t));
    const y1 = Math.min(scene.height - 1, Math.ceil((cam.y + this.viewH) / t));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = scene.cells[y * scene.width + x];
        if (c) {
          yield c;
        }
      }
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}
