import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, DoubleSide, Group, Material, Mesh,
  MeshBasicMaterial, NormalBlending, Object3D, PlaneGeometry, RingGeometry, SRGBColorSpace, Sprite, SpriteMaterial,
  Texture,
} from 'three';
import { ThemePalette } from '../../theme/theme';
import { alpha } from '../color';
import { Scene, SceneCell, cellAt, cellNoise } from '../scene';
import { Piece, WALL_H } from './kit';
import { glowTexture } from './textures';

/**
 * Pieces every kit can use: see-through copies of materials, glows, the exit
 * doorway frame, and the loophole vortex (TH19). Each kit owns one KitParts and
 * frees it in dispose().
 */
export class KitParts {
  readonly glow: Texture = glowTexture();
  private readonly owned: { dispose(): void }[] = [this.glow];
  private readonly vortex: { swirl: Texture; shadow: Texture; wisp: Texture; core: Material; swirlMat: Material;
    swirlInner: Material; shadowMat: Material; wispMat: SpriteMaterial; edge: Material };
  readonly geo = {
    disc: this.keep(new CircleGeometry(0.3, 28).rotateX(-Math.PI / 2)),
    pool: this.keep(new PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2)),
    shadow: this.keep(new PlaneGeometry(2.0, 2.0).rotateX(-Math.PI / 2)),
    swirl: this.keep(new PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2)),
    ring: this.keep(new RingGeometry(0.29, 0.32, 40).rotateX(-Math.PI / 2)),
    jamb: this.keep(new BoxGeometry(0.2, 1.25, 0.34)),
    lintel: this.keep(new BoxGeometry(1.06, 0.2, 0.38)),
    opening: this.keep(new PlaneGeometry(0.66, 1.05)),
  };
  readonly daylight: MeshBasicMaterial;
  readonly opening: MeshBasicMaterial;
  /** Wall boxes for backed(), one geometry per size ("widthxdepth"). */
  private readonly slabs = new Map<string, BoxGeometry>();

  constructor(private readonly palette: ThemePalette) {
    this.daylight = this.additive(palette.exitLight, 0.35);
    this.opening = this.keep(new MeshBasicMaterial({ color: palette.exitLight }));
    const swirl = this.keep(vortexSwirlTexture(palette));
    const shadow = this.keep(vortexShadowTexture(palette));
    const wisp = this.keep(wispTexture(palette));
    this.vortex = {
      swirl, shadow, wisp,
      core: this.keep(new MeshBasicMaterial({ color: palette.pit })),
      swirlMat: this.keep(new MeshBasicMaterial({ map: swirl, transparent: true, depthWrite: false })),
      swirlInner: this.keep(new MeshBasicMaterial({ map: swirl, transparent: true, depthWrite: false, opacity: 0.7 })),
      shadowMat: this.keep(new MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false, blending: NormalBlending })),
      wispMat: this.keep(new SpriteMaterial({ map: wisp, transparent: true, depthWrite: false, opacity: 0.55 })),
      edge: this.additive(palette.loopholeGlow, 0.16, null),
    };
  }

  /** Remembers something to free in dispose(). */
  keep<T extends { dispose(): void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  /** A glowing, see-through material (adds light; never darkens). */
  additive(color: string, opacity: number, map: Texture | null = this.glow): MeshBasicMaterial {
    return this.keep(new MeshBasicMaterial({
      color, map, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
    }));
  }

  /** A flame or glow sprite material. */
  sprite(color: string, opacity = 1): SpriteMaterial {
    return this.keep(new SpriteMaterial({ map: this.glow, color, blending: AdditiveBlending, depthWrite: false, opacity }));
  }

  /** See-through copies of wall materials, for walls between the hero and the camera. */
  seeThrough(materials: Material[]): Material[] {
    return materials.map((m) => {
      const c = this.keep(m.clone());
      c.transparent = true;
      c.opacity = 0.28;
      c.depthWrite = false;
      return c;
    });
  }

  /** A mesh that casts and receives shadows. */
  solid(geometry: BufferGeometry, material: Material | Material[]): Mesh {
    const m = new Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /**
   * Stands a piece of furniture in front of a slab of wall that fills the back
   * of its cell (TH18), so a wall cell still hides what lies behind it. The
   * group is turned towards the cell's first open neighbour (towardsOpen): the
   * slab sits on the far side, full wall height, and the piece stands `front`
   * units out from the cell's centre, facing the open side (+z of the piece).
   *
   * @param piece the furniture, built facing +z with its foot at the origin
   * @param wall materials for the slab (six box faces), usually the theme's plain wall
   * @param depth how deep the slab is, as a fraction of the cell (0 to 1)
   * @param front how far the piece stands from the centre towards the open side
   * @param sides thickness of a wall on each side, from the slab to the cell's
   *   front edge, so the piece stands in an alcove (0 = no side walls). Two
   *   alcoves side by side then have a thin wall between them
   * @returns the group to place at the cell's centre
   */
  backed(piece: Object3D, cell: SceneCell, scene: Scene, wall: Material[], depth: number, front: number,
         sides = 0): Group {
    const g = new Group();
    for (const b of alcoveWalls(depth, sides)) {
      const slab = this.solid(this.box(b.width, b.depth), wall);
      slab.position.set(b.x, 0, b.z);
      g.add(slab);
    }
    piece.position.z = front;
    g.add(piece);
    g.rotation.y = towardsOpen(cell, scene);
    return g;
  }

  /** A full-height box `width` wide and `depth` deep, foot at y = 0; shared per size. */
  private box(width: number, depth: number): BoxGeometry {
    const key = `${width}x${depth}`;
    let geo = this.slabs.get(key);
    if (!geo) {
      geo = this.keep(new BoxGeometry(width, WALL_H, depth).translate(0, WALL_H / 2, 0));
      this.slabs.set(key, geo);
    }
    return geo;
  }

  /** A pool of daylight on the floor. */
  daylightPool(): Mesh {
    const pool = new Mesh(this.geo.pool, this.daylight);
    pool.position.y = 0.015;
    return pool;
  }

  /**
   * A doorway with daylight in it, spanning the corridor and facing the way
   * the hero walks in (towardsOpen), so he sees the light through it.
   */
  doorway(cell: SceneCell, scene: Scene, frame: Material, lintel: Material): Group {
    const door = new Group();
    const left = this.solid(this.geo.jamb, frame);
    left.position.set(-0.42, 0.625, 0);
    const right = this.solid(this.geo.jamb, frame);
    right.position.set(0.42, 0.625, 0);
    const top = this.solid(this.geo.lintel, lintel);
    top.position.set(0, 1.25, 0);
    const opening = new Mesh(this.geo.opening, this.opening);
    opening.position.set(0, 0.53, -0.02);
    door.add(left, right, top, opening);
    // The opening faces the way the hero comes in: towards the exit's open
    // neighbour (the one nearest the entrance if there are several).
    door.rotation.y = towardsOpen(cell, scene);
    return door;
  }

  /**
   * The loophole vortex in 3D (TH19): a black core, two spiral layers turning
   * opposite ways, a shadow that breathes out over the floor, a faint uncanny
   * rim, and dark wisps rising and fading. No rim of stone or wood, so it never
   * reads as a well. With reduced motion it stands still.
   */
  vortexPiece(cell: SceneCell): Piece {
    const v = this.vortex;
    const g = new Group();
    const shadow = new Mesh(this.geo.shadow, v.shadowMat);
    shadow.position.y = 0.011;
    const core = new Mesh(this.geo.disc, v.core);
    core.position.y = 0.013;
    core.scale.setScalar(0.85);
    const outer = new Mesh(this.geo.swirl, v.swirlMat);
    outer.position.y = 0.016;
    const inner = new Mesh(this.geo.swirl, v.swirlInner);
    inner.position.y = 0.018;
    inner.scale.setScalar(0.62);
    const rim = new Mesh(this.geo.ring, v.edge);
    rim.position.y = 0.02;
    g.add(shadow, core, outer, inner, rim);
    const wisps: Sprite[] = [];
    for (let i = 0; i < 5; i++) {
      const w = new Sprite(v.wispMat);
      wisps.push(w);
      g.add(w);
    }
    const phase = cellNoise(cell.x, cell.y, 80) * Math.PI * 2;
    const animate = (time: number, motion: boolean) => {
      const t = motion ? time : 0;
      outer.rotation.y = phase - t / 900;
      inner.rotation.y = phase + t / 650;
      const breathe = 1 + (motion ? 0.08 * Math.sin(t / 700 + phase) : 0);
      shadow.scale.setScalar(breathe);
      wisps.forEach((w, i) => {
        // each wisp rises from the core, drifts round, grows and fades out
        const f = ((t / 2600) + cellNoise(cell.x * 7 + i, cell.y, 81)) % 1;
        const a = phase + i * 1.26 + f * 2;
        w.position.set(Math.cos(a) * 0.18 * (0.5 + f), 0.05 + f * 0.85, Math.sin(a) * 0.18 * (0.5 + f));
        const s = (0.18 + f * 0.4) * Math.sin(Math.PI * f);
        w.scale.set(s, s, 1);
      });
    };
    animate(0, false);
    return { object: g, animate };
  }

  dispose(): void {
    this.owned.forEach((o) => o.dispose());
  }
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  return [c, ctx];
}

function texture(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Three spiral arms in the theme's loophole colour, darkening to the centre. */
function vortexSwirlTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas(256);
  const cx = 128;
  ctx.lineCap = 'round';
  for (const [width, colour, strength, offset] of [[16, p.loophole, 0.95, 0], [5, p.loopholeGlow, 0.22, 0.4]] as const) {
    ctx.strokeStyle = alpha(colour, strength);
    ctx.lineWidth = width;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let s = 0; s <= 40; s++) {
        const th = (s / 40) * Math.PI * 2.3;
        const r = 8 + 112 * (s / 40);
        const a = th + offset + (arm * Math.PI * 2) / 3;
        const x = cx + Math.cos(a) * r;
        const y = cx + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const core = ctx.createRadialGradient(cx, cx, 0, cx, cx, 70);
  core.addColorStop(0, alpha(p.pit, 1));
  core.addColorStop(1, alpha(p.pit, 0));
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 256, 256);
  // fade the outer edge so the square never shows
  const fade = ctx.createRadialGradient(cx, cx, 90, cx, cx, 128);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 256, 256);
  return texture(c);
}

/** A dark stain with tendrils, for the shadow seeping out round the vortex. */
function vortexShadowTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas(256);
  const cx = 128;
  const base = ctx.createRadialGradient(cx, cx, 10, cx, cx, 128);
  base.addColorStop(0, alpha(p.pit, 0.85));
  base.addColorStop(0.45, alpha(p.pit, 0.45));
  base.addColorStop(1, alpha(p.pit, 0));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.filter = 'blur(5px)';
  ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + cellNoise(k, 0, 82) * 0.5;
    const reach = 70 + cellNoise(k, 1, 82) * 45;
    ctx.strokeStyle = alpha(p.pit, 0.6);
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 30, cx + Math.sin(a) * 30);
    ctx.quadraticCurveTo(cx + Math.cos(a + 0.5) * reach * 0.7, cx + Math.sin(a + 0.5) * reach * 0.7,
      cx + Math.cos(a + 0.9) * reach, cx + Math.sin(a + 0.9) * reach);
    ctx.stroke();
  }
  ctx.filter = 'none';
  return texture(c);
}

/** A soft dark puff for the rising wisps. */
function wispTexture(p: ThemePalette): Texture {
  const [c, ctx] = canvas(64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, alpha(p.pit, 0.9));
  g.addColorStop(0.5, alpha(p.loophole, 0.5));
  g.addColorStop(1, alpha(p.pit, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return texture(c);
}

/** A full-height wall box in a cell: its size and where its centre is (cell centre = 0, 0). */
export interface WallBox {
  width: number;
  depth: number;
  x: number;
  z: number;
}

/**
 * The walls of a furniture cell, before it is turned to face the open side
 * (+z): a slab across the back, and with `sides` > 0 a thin wall down each
 * side from the slab to the front edge, making an alcove (TH18).
 *
 * @param depth the back slab's depth, as a fraction of the cell
 * @param sides the side walls' thickness (0 = none)
 * @return one box for the back, then one per side
 */
export function alcoveWalls(depth: number, sides: number): WallBox[] {
  const boxes: WallBox[] = [{ width: 1, depth, x: 0, z: -(0.5 - depth / 2) }];
  if (sides > 0) {
    const long = 1 - depth; // from the slab's face to the front of the cell
    for (const side of [-1, 1]) {
      boxes.push({ width: sides, depth: long, x: side * (0.5 - sides / 2), z: 0.5 - long / 2 });
    }
  }
  return boxes;
}

/**
 * The yaw that turns a piece's front (+z) towards an open neighbour of its
 * cell, so statues face the corridor and stairs rise away from it. When more
 * than one neighbour is known to be open, the one nearest the entrance wins
 * (the side the player most likely comes from); ties go south, east, north,
 * west.
 *
 * @param cell the cell the piece stands in
 * @param scene the scene, to see which neighbours are known and open
 * @returns the yaw in radians; 0 if no neighbour is known to be open
 */
export function towardsOpen(cell: SceneCell, scene: Scene): number {
  const options: [number, number, number][] = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
  const entrance = scene.cells.find((c) => c?.type === 'ENTRANCE');
  let best: [number, number, number] | null = null;
  let nearest = Infinity;
  for (const option of options) {
    const [dx, dy] = option;
    const n = cellAt(scene, cell.x + dx, cell.y + dy);
    if (n === null || n.type === 'WALL') continue;
    const d = entrance ? (n.x - entrance.x) ** 2 + (n.y - entrance.y) ** 2 : 0;
    if (d < nearest) {
      nearest = d;
      best = option;
    }
  }
  return best ? best[2] : 0;
}
