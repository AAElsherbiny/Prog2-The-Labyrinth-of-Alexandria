import {
  BoxGeometry, CanvasTexture, CircleGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide,
  ExtrudeGeometry, Group, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  Quaternion, RepeatWrapping, SRGBColorSpace, Shape, SphereGeometry, Sprite, SpriteMaterial, Texture, TorusGeometry,
  Vector3,
} from 'three';
import { ThemePalette } from '../../../theme/theme';
import { alpha, mix } from '../../color';
import { drawCoralFace, drawHoledFace, drawRuinFace, drawRuinTop, drawSand, drawTornSail } from '../../canvas2d/sunken-art';
import { WallStyle } from '../../canvas2d/tile-painter';
import { Scene, SceneCell, cellAt, cellNoise } from '../../scene';
import { shipwreckOf } from '../../shipwreck';
import { Piece, ThemeKit3D, WALL_H } from '../kit';
import { Secret } from '../../secret';
import { SecretParts } from '../secret-parts';
import { KitParts, towardsOpen } from '../kit-parts';

/**
 * The Sunken Alexandria in 3D (TH18, TH21): drowned walls with algae fronds
 * swaying on them, coral growing on some, fish circling the ones broken open;
 * broken fluted columns and treasure chests standing before a broken wall that
 * fills the back of their cell, and one listing shipwreck with torn sails; sand with sea grass and shells; a trench for the
 * well; the anchor line at the entrance; a sunlit gap at the exit; a pearl in
 * a clam. The water itself (fog, light shafts, bubbles) is the renderer's (TH22).
 */
export class SunkenKit implements ThemeKit3D {
  private readonly parts: KitParts;
  /** Story mode's secret in this theme (EG1 to EG3). */
  private readonly secretParts: SecretParts;
  readonly floor: Material;
  private readonly walls = new Map<WallStyle, Material[]>();
  private readonly seeThrough = new Map<WallStyle, Material[]>();
  private readonly m: Record<'stone' | 'wood' | 'gold' | 'pit' | 'rope' | 'iron' | 'pearl' | 'shell' | 'algae' |
    'algaeDark' | 'fish' | 'fish2' | 'rock' | 'sail' | 'scrap', Material> & { coral: Material[]; glow: SpriteMaterial; gemGlow: SpriteMaterial };
  private readonly geo = {
    frond: new PlaneGeometry(0.06, 0.4).translate(0, 0.2, 0),
    blade: new PlaneGeometry(0.03, 0.3).translate(0, 0.15, 0),
    branch: new CylinderGeometry(0.015, 0.03, 0.22, 5).translate(0, 0.11, 0),
    brain: new SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    fish: new ConeGeometry(0.035, 0.14, 6).rotateZ(-Math.PI / 2),
    tail: new PlaneGeometry(0.06, 0.06).rotateY(Math.PI / 2),
    columnBase: new BoxGeometry(0.52, 0.12, 0.52),
    drum: new CylinderGeometry(0.2, 0.2, 0.3, 16),
    shaft: new CylinderGeometry(0.19, 0.21, 1, 16).translate(0, 0.5, 0),
    capital: new BoxGeometry(0.5, 0.1, 0.5),
    chest: new BoxGeometry(0.5, 0.28, 0.34),
    lid: new BoxGeometry(0.5, 0.05, 0.34),
    strap: new BoxGeometry(0.03, 0.29, 0.35),
    coin: new CylinderGeometry(0.035, 0.035, 0.01, 10),
    gold: new BoxGeometry(0.44, 0.04, 0.28),
    hull: hullGeometry(),
    mast: new CylinderGeometry(0.04, 0.05, 0.9, 8),
    mastTall: new CylinderGeometry(0.035, 0.05, 1.5, 8).translate(0, 0.75, 0),
    yard: new CylinderGeometry(0.02, 0.02, 0.9, 6).rotateX(Math.PI / 2),
    sail: new PlaneGeometry(0.85, 0.8).translate(0, -0.4, 0).rotateY(Math.PI / 2),
    scrap: new PlaneGeometry(0.5, 0.45).translate(0, -0.22, 0),
    post: new BoxGeometry(0.03, 0.16, 0.03),
    rail: new BoxGeometry(0.34, 0.03, 0.03),
    line: new CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0),
    bowsprit: new CylinderGeometry(0.02, 0.035, 0.55, 6).translate(0, 0.275, 0),
    rope: new CylinderGeometry(0.012, 0.012, 3.5, 5),
    shank: new BoxGeometry(0.04, 0.4, 0.04),
    fluke: new TorusGeometry(0.14, 0.025, 6, 12, Math.PI),
    trench: new CircleGeometry(0.3, 18).rotateX(-Math.PI / 2),
    rock: new DodecahedronGeometry(0.09, 0),
    pearl: new SphereGeometry(0.075, 16, 12),
    valve: new SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    shellSmall: new SphereGeometry(0.05, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    beam: new CylinderGeometry(0.3, 0.45, 3.5, 16, 1, true),
    core: new CylinderGeometry(0.12, 0.22, 3.5, 12, 1, true),
    rung: new BoxGeometry(0.34, 0.03, 0.045),
  };

  constructor(private readonly palette: ThemePalette) {
    const p = palette;
    const k = this.parts = new KitParts(p);
    this.secretParts = new SecretParts(k, p);
    Object.values(this.geo).forEach((g) => k.keep(g));
    const standard = (opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
      k.keep(new MeshStandardMaterial({ roughness: 0.9, ...opts }));
    const tex = (draw: (ctx: CanvasRenderingContext2D) => void, repeat = 1) => k.keep(paint(draw, repeat));
    this.floor = standard({ map: tex((c) => drawSand(c, p, 0, 0, 256, 256, 2, 3)) });
    const top = standard({ map: tex((c) => drawRuinTop(c, p, 0, 0, 256, 256, 7)) });
    const block = (s: Material) => [s, s, top, top, s, s];
    const styles: [WallStyle, Material[]][] = [
      ['ruin', block(standard({ map: tex((c) => drawRuinFace(c, p, 0, 0, 256, 256, 3)) }))],
      ['holed', block(standard({ map: tex((c) => drawHoledFace(c, p, 0, 0, 256, 256, 5, true)) }))],
      ['coral', block(standard({ map: tex((c) => drawCoralFace(c, p, 0, 0, 256, 256, 6)) }))],
    ];
    for (const [style, mats] of styles) {
      this.walls.set(style, mats);
      this.seeThrough.set(style, k.seeThrough(mats));
    }
    const a = (i: number) => p.accents[i] ?? p.wallLight;
    const plain = (color: string, opts: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => standard({ color, ...opts });
    this.m = {
      stone: plain(mix(p.wallTop, p.wallLight, 0.3), { map: tex((c) => flutes(c, p), 1) }),
      wood: plain('#ffffff', { map: tex((c) => planks(c, p), 1) }),
      gold: plain(a(7), { metalness: 0.8, roughness: 0.35, emissive: a(7), emissiveIntensity: 0.15 }),
      pit: k.keep(new MeshBasicMaterial({ color: p.pit })),
      rope: plain(p.entrance, { roughness: 1 }),
      iron: plain(p.wallMortar, { metalness: 0.6, roughness: 0.6 }),
      pearl: plain(p.gem, { roughness: 0.15, metalness: 0.1, emissive: p.gemLight, emissiveIntensity: 0.35 }),
      shell: plain(mix(a(1), p.parchment, 0.55), { side: DoubleSide }),
      algae: plain(a(5), { side: DoubleSide, roughness: 1 }),
      algaeDark: plain(a(6), { side: DoubleSide, roughness: 1 }),
      fish: plain(a(2), { emissive: a(2), emissiveIntensity: 0.2 }),
      fish2: plain(a(3), { emissive: a(3), emissiveIntensity: 0.2 }),
      rock: plain(p.wellRim, { flatShading: true }),
      // torn sails: the 2D art painted on a transparent canvas, cut out by alpha
      sail: standard({ map: k.keep(paintSail(p, 11)), transparent: true, alphaTest: 0.3, side: DoubleSide }),
      scrap: standard({ map: k.keep(paintSail(p, 18)), transparent: true, alphaTest: 0.3, side: DoubleSide }),
      coral: [0, 1, 4].map((i) => plain(a(i), { roughness: 0.8 })),
      glow: k.sprite(a(7), 0.6),
      gemGlow: k.sprite(p.gemLight, 0.75),
    };
  }

  wallMaterials(style: WallStyle, seeThrough: boolean): Material[] {
    const map = seeThrough ? this.seeThrough : this.walls;
    return map.get(style) ?? map.get('ruin')!;
  }

  wallExtras(style: WallStyle, cell: SceneCell): Piece | null {
    if (style === 'coral') return this.coralGrowth(cell, WALL_H);
    if (style === 'holed') return this.fishSchool(cell, WALL_H);
    if (cellNoise(cell.x, cell.y, 181) < 0.45) return this.fronds(cell, WALL_H);
    return null;
  }

  /**
   * Columns and chests stand in front of a broken wall that fills the back of
   * their cell (away from the open water), so a wall cell still hides what is
   * behind it. The ship builds itself over its two cells.
   */
  furniture(style: WallStyle, cell: SceneCell, scene: Scene, seeThrough: boolean): Piece {
    switch (style) {
      case 'column':
        return { object: this.parts.backed(this.column(cell), cell, scene, this.wallMaterials('ruin', seeThrough), 0.4, 0.1) };
      case 'chest': {
        const chest = this.chest(cell);
        return { ...chest, object: this.parts.backed(chest.object, cell, scene, this.wallMaterials('ruin', seeThrough), 0.5, 0.24) };
      }
      case 'ship-bow': return this.ship(cell, scene);
      default: return { object: new Group() }; // 'ship-stern': the bow builds the whole ship
    }
  }

  /** A trench in the sea bed: a dark crack with rocks along its lips. */
  well(cell: SceneCell): Piece {
    const g = new Group();
    const crack = new Mesh(this.geo.trench, this.m.pit);
    crack.scale.set(1.5, 1, 0.75);
    crack.position.y = 0.012;
    g.add(crack);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + cellNoise(cell.x, cell.y, 50 + i);
      const rock = this.parts.solid(this.geo.rock, this.m.rock);
      rock.position.set(Math.cos(a) * 0.42, 0.03, Math.sin(a) * 0.22);
      rock.scale.setScalar(0.7 + cellNoise(cell.x, cell.y, 60 + i) * 0.6);
      g.add(rock);
    }
    g.rotation.y = cellNoise(cell.x, cell.y, 61) * Math.PI;
    return { object: g };
  }

  loophole(cell: SceneCell): Piece {
    return this.parts.vortexPiece(cell);
  }

  /** The anchor line rising out of sight to the boat, its anchor on the sand. */
  entrance(): Piece {
    const g = new Group();
    const rope = this.parts.solid(this.geo.rope, this.m.rope);
    // In a corner of the cell, so the line is not between the diver and the camera.
    rope.position.set(0.32, 1.75, -0.32);
    const shank = this.parts.solid(this.geo.shank, this.m.iron);
    shank.position.set(0.32, 0.2, -0.32);
    const fluke = this.parts.solid(this.geo.fluke, this.m.iron);
    fluke.rotation.z = Math.PI;
    fluke.position.set(0.32, 0.14, -0.32);
    g.add(rope, shank, fluke, this.parts.daylightPool());
    return { object: g };
  }

  /** A gap between two broken columns, a shaft of sunlight pouring down through it. */
  exit(cell: SceneCell, scene: Scene): Piece {
    const g = new Group();
    for (const side of [-1, 1]) {
      const c = this.column({ ...cell, x: cell.x + side * 10 });
      c.position.set(side * 0.38, 0, 0);
      c.scale.setScalar(0.8);
      g.add(c);
    }
    // Daylight from the surface: a wide shaft, a bright core and a strong pool,
    // brighter than anything else down here so the way out is easy to spot.
    const beam = new Mesh(this.geo.beam, this.parts.additive(this.palette.exitLight, 0.22, null));
    beam.position.y = 1.75;
    const core = new Mesh(this.geo.core, this.parts.additive(this.palette.exitLight, 0.3, null));
    core.position.y = 1.75;
    const pool = this.parts.daylightPool();
    const halo = this.parts.daylightPool();
    halo.scale.setScalar(1.6);
    // A rope ladder let down from a boat, out of sight above the walls.
    const ladder = new Group();
    for (const side of [-1, 1]) {
      const rope = this.parts.solid(this.geo.rope, this.m.rope);
      rope.position.set(side * 0.16, 1.75, 0);
      ladder.add(rope);
    }
    for (let y = 0.25; y < 3.4; y += 0.3) {
      const rung = this.parts.solid(this.geo.rung, this.m.wood);
      rung.position.y = y;
      ladder.add(rung);
    }
    ladder.position.z = -0.1;
    ladder.rotation.x = -0.06; // hanging a little out from the wall, its foot on the sand
    g.add(beam, core, pool, halo, ladder);
    g.rotation.y = towardsOpen(cell, scene); // the gap faces the way the diver swims in
    return {
      object: g,
      animate: (time, motion) => { // the ladder sways in the swell
        ladder.rotation.z = motion ? Math.sin(time / 1400) * 0.025 : 0;
      },
    };
  }

  /** Sea grass swaying on about one floor cell in eight, a shell on one in ten (as in 2D). */
  floorDetail(cell: SceneCell): Piece | null {
    if (cell.type !== 'FLOOR') return null;
    const grass = cellNoise(cell.x, cell.y, 74) < 0.12;
    const shell = cellNoise(cell.x, cell.y, 75) < 0.1;
    if (!grass && !shell) return null;
    const g = new Group();
    const blades: Mesh[] = [];
    if (grass) {
      for (let i = 0; i < 7; i++) {
        const b = new Mesh(this.geo.blade, i % 2 ? this.m.algae : this.m.algaeDark);
        b.position.set((cellNoise(cell.x, i, 182) - 0.5) * 0.3, 0, (cellNoise(cell.y, i, 183) - 0.5) * 0.3);
        b.rotation.y = cellNoise(cell.x + i, cell.y, 184) * Math.PI;
        b.scale.y = 0.7 + cellNoise(cell.x, cell.y + i, 185) * 0.8;
        blades.push(b);
        g.add(b);
      }
    }
    if (shell) {
      const s = this.parts.solid(this.geo.shellSmall, this.m.shell);
      s.scale.set(1, 0.35, 1);
      s.position.set(0.2, 0, -0.15);
      g.add(s);
    }
    const phase = cellNoise(cell.x, cell.y, 186) * 6;
    return {
      object: g,
      animate: (time, motion) => blades.forEach((b, i) => { b.rotation.z = motion ? Math.sin(time / 900 + phase + i) * 0.25 : 0; }),
    };
  }

  /** A pearl in an open clam shell, softly glowing. */
  gem(): Object3D {
    const g = new Group();
    const lower = this.parts.solid(this.geo.valve, this.m.shell);
    lower.scale.set(1, 0.35, 0.8);
    lower.rotation.x = Math.PI; // cupped, opening upwards
    lower.position.y = -0.04;
    const upper = this.parts.solid(this.geo.valve, this.m.shell);
    upper.scale.set(1, 0.35, 0.8);
    upper.position.set(0, -0.03, -0.1);
    upper.rotation.x = -1.0; // lifted open
    const pearl = this.parts.solid(this.geo.pearl, this.m.pearl);
    pearl.position.y = 0.01;
    const halo = new Sprite(this.m.gemGlow);
    halo.scale.set(0.8, 0.8, 1);
    g.add(lower, upper, pearl, halo);
    return g;
  }

  secret(secret: Secret, cell: SceneCell, scene: Scene): Piece | null {
    return this.secretParts.coins(secret.found);
  }

  dispose(): void {
    this.parts.dispose();
  }

  /** Coral on top of a wall: branching coral in two colours and a brain coral. */
  private coralGrowth(cell: SceneCell, top: number): Piece {
    const g = new Group();
    for (let i = 0; i < 3; i++) {
      const mat = this.m.coral[i % this.m.coral.length];
      const stem = new Group();
      const trunk = this.parts.solid(this.geo.branch, mat);
      stem.add(trunk);
      for (let j = 0; j < 3; j++) {
        const twig = this.parts.solid(this.geo.branch, mat);
        twig.position.y = 0.16;
        twig.rotation.set(0.6, (j / 3) * Math.PI * 2 + i, 0);
        twig.scale.setScalar(0.7);
        stem.add(twig);
      }
      stem.position.set((cellNoise(cell.x, i, 187) - 0.5) * 0.6, top, (cellNoise(cell.y, i, 188) - 0.5) * 0.6);
      stem.scale.setScalar(1.2 + cellNoise(cell.x, cell.y + i, 189));
      g.add(stem);
    }
    const brain = this.parts.solid(this.geo.brain, this.m.coral[1]);
    brain.position.set(0.2, top, -0.2);
    g.add(brain);
    return { object: g };
  }

  /** Two small fish circling a wall broken open. */
  private fishSchool(cell: SceneCell, top: number): Piece {
    const g = new Group();
    const fish = [this.m.fish, this.m.fish2].map((mat) => {
      const f = new Group();
      f.add(new Mesh(this.geo.fish, mat));
      const tail = new Mesh(this.geo.tail, mat);
      tail.position.x = -0.09;
      f.add(tail);
      g.add(f);
      return f;
    });
    const phase = cellNoise(cell.x, cell.y, 190) * 6;
    const animate = (time: number, motion: boolean) => fish.forEach((f, i) => {
      const a = (motion ? time / (1600 + i * 400) : 0) + phase + i * Math.PI;
      const r = 0.6 + i * 0.12;
      f.position.set(Math.cos(a) * r, top * (0.45 + i * 0.2), Math.sin(a) * r);
      f.rotation.y = -a; // facing along the circle
    });
    animate(0, false);
    return { object: g, animate };
  }

  /** Algae fronds along the top of a wall, swaying with the current. */
  private fronds(cell: SceneCell, top: number): Piece {
    const g = new Group();
    const fronds: Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const f = new Mesh(this.geo.frond, i % 2 ? this.m.algae : this.m.algaeDark);
      f.position.set((cellNoise(cell.x, i, 191) - 0.5) * 0.8, top, (cellNoise(cell.y, i, 192) - 0.5) * 0.8);
      f.rotation.y = cellNoise(cell.x + i, cell.y, 193) * Math.PI;
      f.scale.y = 0.6 + cellNoise(cell.x, cell.y + i, 194) * 0.8;
      fronds.push(f);
      g.add(f);
    }
    const phase = cellNoise(cell.x, cell.y, 195) * 6;
    return {
      object: g,
      animate: (time, motion) => fronds.forEach((f, i) => { f.rotation.z = motion ? Math.sin(time / 800 + phase + i) * 0.3 : 0; }),
    };
  }

  /**
   * A fluted column nearly as tall as the walls, on its base. Some still carry
   * their capital; the others are snapped off lower. A fallen drum lies beside it.
   */
  private column(cell: SceneCell): Group {
    const g = new Group();
    const base = this.parts.solid(this.geo.columnBase, this.m.stone);
    base.position.y = 0.06;
    const whole = cellNoise(cell.x, cell.y, 196) < 0.5;
    const height = whole ? WALL_H * 0.92 : WALL_H * (0.6 + cellNoise(cell.x, cell.y, 204) * 0.2);
    const shaft = this.parts.solid(this.geo.shaft, this.m.stone);
    shaft.scale.y = height - 0.12;
    shaft.position.y = 0.12;
    shaft.rotation.z = (cellNoise(cell.x, cell.y, 197) - 0.5) * 0.06; // leaning a little
    g.add(base, shaft);
    if (whole) {
      const cap = this.parts.solid(this.geo.capital, this.m.stone);
      cap.position.y = height + 0.04;
      g.add(cap);
    }
    const drum = this.parts.solid(this.geo.drum, this.m.stone);
    drum.rotation.set(0, cellNoise(cell.x, cell.y, 198) * Math.PI, Math.PI / 2);
    drum.position.set(0.3, 0.2, 0.15);
    g.add(drum);
    return g;
  }

  /** A treasure chest half in the sand, lid thrown open, gold inside and spilled, a soft glint. */
  private chest(cell: SceneCell): Piece {
    const g = new Group();
    const box = this.parts.solid(this.geo.chest, this.m.wood);
    box.position.y = 0.1; // sunk a little into the sand
    const hinge = new Group();
    hinge.position.set(0, 0.24, -0.17);
    const lid = this.parts.solid(this.geo.lid, this.m.wood);
    lid.position.set(0, 0, 0.17);
    hinge.rotation.x = -1.9; // thrown back, against the wall behind
    hinge.add(lid);
    const gold = this.parts.solid(this.geo.gold, this.m.gold);
    gold.position.y = 0.24;
    const straps = [-0.17, 0.17].map((x) => {
      const s = this.parts.solid(this.geo.strap, this.m.gold);
      s.position.set(x, 0.1, 0);
      return s;
    });
    g.add(box, hinge, gold, ...straps);
    for (let i = 0; i < 7; i++) {
      const coin = this.parts.solid(this.geo.coin, this.m.gold);
      const a = cellNoise(cell.x, cell.y, 200 + i) * Math.PI; // spilled forwards, towards the water
      coin.position.set(Math.cos(a) * 0.3, 0.005, 0.15 + Math.sin(a) * 0.12);
      coin.rotation.z = cellNoise(cell.x, cell.y, 210 + i) * 0.4;
      g.add(coin);
    }
    const glint = new Sprite(this.m.glow);
    glint.position.y = 0.32;
    glint.scale.set(0.6, 0.6, 1);
    g.add(glint);
    g.rotation.y = (cellNoise(cell.x, cell.y, 199) - 0.5) * 0.4; // not quite square to the wall
    return { object: g };
  }

  /**
   * The shipwreck across the bow and stern cells: a wooden hull listing on its
   * side and half sunk in the sand, its holed side turned to the open water; a
   * broken railing; a mast still standing with its yard and a torn sail,
   * rigging lines and a bowsprit; a second mast snapped off and lying across
   * with a scrap of sail; algae hanging off the rail.
   */
  private ship(cell: SceneCell, scene: Scene): Piece {
    const wreck = shipwreckOf(scene);
    const alongX = !wreck || wreck.stern.x === cell.x + 1;
    const stern = wreck?.stern ?? { x: cell.x + 1, y: cell.y };
    const open = (x: number, y: number) => {
      const c = cellAt(scene, x, y);
      return c !== null && c.type !== 'WALL';
    };
    // Does open water lie on the south side (east-west ship) or the east side (north-south ship)?
    const plus = alongX ? open(cell.x, cell.y + 1) || open(stern.x, stern.y + 1)
      : open(cell.x + 1, cell.y) || open(stern.x + 1, stern.y);
    const body = new Group();
    const hull = this.parts.solid(this.geo.hull, this.m.wood);
    hull.scale.y = 1.3; // the shape is 1.9 long, 0.5 high and 0.6 wide, from its corner
    hull.position.set(-0.95, -0.08, -0.3);
    body.add(hull);
    const deck = 0.57; // top of the hull
    for (let i = 0; i < 3; i++) { // holes where planks are gone, on the side facing the water (+z)
      const hole = new Mesh(this.parts.geo.disc, this.m.pit);
      hole.rotation.x = Math.PI / 2;
      hole.scale.set(0.35 + cellNoise(i, 1, 201) * 0.2, 0.22, 1);
      hole.position.set(-0.55 + i * 0.5, 0.25, 0.305);
      body.add(hole);
    }
    for (const side of [-1, 1]) { // railing on posts, broken off in places
      for (let k = 0; k < 5; k++) {
        if (cellNoise(k, side, 205) < 0.25) continue;
        const x = -0.85 + k * 0.34;
        const post = this.parts.solid(this.geo.post, this.m.wood);
        post.position.set(x, deck + 0.08, side * 0.28);
        const rail = this.parts.solid(this.geo.rail, this.m.wood);
        rail.position.set(x + 0.17, deck + 0.16, side * 0.28);
        body.add(post, rail);
      }
    }
    const mast = this.parts.solid(this.geo.mastTall, this.m.wood); // the mainmast, still standing
    mast.position.set(0.1, deck - 0.1, 0);
    const yard = this.parts.solid(this.geo.yard, this.m.wood);
    yard.position.set(0.1, deck + 1.2, 0);
    const sail = new Mesh(this.geo.sail, this.m.sail);
    sail.position.set(0.14, deck + 1.18, 0);
    body.add(mast, yard, sail);
    const top = new Vector3(0.1, deck + 1.35, 0);
    for (const end of [new Vector3(0.9, deck, 0), new Vector3(-0.9, deck, 0), new Vector3(0.1, deck, 0.28),
      new Vector3(0.1, deck, -0.28)]) {
      body.add(this.line(top, end)); // rigging
    }
    const bowsprit = this.parts.solid(this.geo.bowsprit, this.m.wood);
    bowsprit.position.set(0.9, deck - 0.05, 0);
    bowsprit.rotation.z = -1.1;
    const fallen = this.parts.solid(this.geo.mast, this.m.wood); // the foremast, snapped and lying across
    fallen.rotation.set(0.3, 0, 1.35);
    fallen.position.set(-0.45, deck, 0.2);
    const scrap = new Mesh(this.geo.scrap, this.m.scrap);
    scrap.position.set(-0.5, deck + 0.05, 0.3);
    scrap.rotation.set(-0.3, 0.2, 0);
    body.add(bowsprit, fallen, scrap);
    for (let i = 0; i < 6; i++) { // algae off the rail
      const f = new Mesh(this.geo.frond, i % 2 ? this.m.algae : this.m.algaeDark);
      f.rotation.x = Math.PI;
      f.position.set(-0.8 + i * 0.3, deck, 0.3);
      f.scale.y = 0.5 + cellNoise(i, 2, 202) * 0.5;
      body.add(f);
    }
    // Listing away from the water, bow a little down, so the holed side and the
    // deck face the diver and the masts lean back over the walls. The order YXZ
    // tips the ship first and then turns it, so the list follows the turn.
    const list = new Group();
    list.rotation.order = 'YXZ';
    // +z faces south for an east-west ship and west once turned north-south (-PI/2 below).
    const towardsWater = alongX ? plus : !plus;
    list.rotation.set(-0.35, towardsWater ? 0 : Math.PI, 0.06);
    list.add(body);
    const g = new Group();
    g.add(list);
    // The bow cell is the origin; the ship's middle is half a cell towards the stern.
    g.position.set(alongX ? 0.5 : 0, 0, alongX ? 0 : 0.5);
    g.rotation.y = alongX ? 0 : -Math.PI / 2;
    return {
      object: g,
      animate: (time, motion) => {
        sail.rotation.x = motion ? Math.sin(time / 1300) * 0.08 : 0; // the sail stirs in the current
        scrap.rotation.z = motion ? Math.sin(time / 1100 + 1) * 0.1 : 0;
      },
    };
  }

  /** A thin rope from a to b. */
  private line(a: Vector3, b: Vector3): Mesh {
    const rope = new Mesh(this.geo.line, this.m.rope);
    const dir = b.clone().sub(a);
    rope.position.copy(a);
    rope.scale.y = dir.length();
    rope.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    return rope;
  }
}

/**
 * The hull's side profile (pointed bow at +x, square stern), extruded to the
 * ship's beam.
 */
function hullGeometry(): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(0, 0.12);
  s.lineTo(0.05, 0);
  s.lineTo(1.5, 0);
  s.quadraticCurveTo(1.85, 0.08, 1.9, 0.5);
  s.lineTo(1.6, 0.45);
  s.lineTo(0, 0.5);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false });
}

function paint(draw: (ctx: CanvasRenderingContext2D) => void, repeat: number): Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  draw(ctx);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}

/** Fluting for column stone: vertical grooves, worn. */
function flutes(ctx: CanvasRenderingContext2D, p: ThemePalette): void {
  ctx.fillStyle = mix(p.wallTop, p.wallLight, 0.3);
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = alpha(p.wallMortar, 0.35);
  for (let k = 0; k < 12; k++) ctx.fillRect(k * 21 + 8, 0, 6, 256);
  ctx.fillStyle = alpha(p.accents[5] ?? p.wallMortar, 0.5); // algae near the foot
  ctx.fillRect(0, 200, 256, 56);
}

/** Old ship's planks, darkened and green-stained. */
function planks(ctx: CanvasRenderingContext2D, p: ThemePalette): void {
  ctx.fillStyle = '#6e4e33'; // waterlogged oak
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = alpha(p.wallMortar, 0.8);
  ctx.lineWidth = 4;
  for (let k = 0; k < 8; k++) {
    ctx.beginPath();
    ctx.moveTo(0, k * 32);
    ctx.lineTo(256, k * 32);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(p.accents[6] ?? p.wallMortar, 0.35);
  for (let k = 0; k < 30; k++) {
    ctx.fillRect(cellNoise(k, 0, 203) * 256, cellNoise(k, 1, 203) * 256, 18, 10);
  }
}

/** A torn sail for the 3D ship: the 2D art on a transparent canvas, so rips and the ragged edge cut through. */
function paintSail(p: ThemePalette, seed: number): Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  drawTornSail(ctx, p, 0, 0, 256, 256, seed);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
