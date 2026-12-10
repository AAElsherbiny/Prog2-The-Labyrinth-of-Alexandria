import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, ConeGeometry,
  CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, LatheGeometry, Material, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, RepeatWrapping, SRGBColorSpace,
  SphereGeometry, SpotLight, Sprite, SpriteMaterial, Texture, TorusGeometry, Vector2,
} from 'three';
import { ThemePalette } from '../../../theme/theme';
import { alpha, mix } from '../../color';
import {
  drawArchFace, drawLimestoneFace, drawLimestoneTop, drawWindowFace,
} from '../../canvas2d/lighthouse-art';
import { WallStyle } from '../../canvas2d/tile-painter';
import { pharosOf } from '../../pharos';
import { Scene, SceneCell, cellNoise } from '../../scene';
import { Landmark3D, Piece, ThemeKit3D, WALL_H } from '../kit';
import { KitParts } from '../kit-parts';
import { floorTexture } from '../textures';

/** Accent indices (lighthouse.theme.ts). */
const BRONZE = 0;
const VERDIGRIS = 1;
const SEA = 3;
const MOON = 4;
const ROPE = 5;
const FIRE = 6;
const OPAL_RED = 7;

/** The tower's tiers (units = cells): the square base, the octagon, the round top, the lantern room. */
const BASE_W = 2.4;
const BASE_H = 3.2;
const OCT_R = 0.85;
const OCT_H = 2.2;
const ROUND_R = 0.55;
const ROUND_H = 1.2;
const FIRE_Y = BASE_H + 0.25 + OCT_H + ROUND_H + 0.45;
/** The whole tower is built this much bigger than the sizes above. */
const TOWER_SCALE = 1.0;
/** The beam's spotlight: brightness (candela, no fall-off with distance) and half-angle of its cone. */
const BEAM_POWER = 1.6;
const BEAM_ANGLE = 0.14;
/** How far the beam reaches, and how fast it turns (radians per ms). */
const BEAM_LENGTH = 40;
const BEAM_SPEED = 1 / 2600;

/**
 * The fortress at the foot of the Lighthouse of Pharos in 3D (TH12, TH18,
 * TH18): limestone walls (plain, with windows onto the sea in the outer wall, or
 * with bricked-up arches); furniture standing before a limestone slab that fills the back of
 * its cell (firewood, a hoist, Triton statues, ropes and an anchor,
 * broken stairs); open trapdoors; sea-green
 * vortices; steps out of the sea at the entrance; a moonlit gate at the exit;
 * the sea opal. Outside the maze, the tower itself (landmark), with its
 * fire, its turning beam, the stars and the moon.
 */
export class LighthouseKit implements ThemeKit3D {
  private readonly parts: KitParts;
  /** The stars, kept between rebuilds (see stars()). */
  private sky: { key: string; points: Points } | null = null;
  readonly floor: Material;
  private readonly walls = new Map<WallStyle, Material[]>();
  private readonly seeThrough = new Map<WallStyle, Material[]>();
  private readonly m: Record<'stone' | 'wood' | 'bark' | 'logEnd' | 'bronze' | 'iron' | 'rope' |
    'pit' | 'hatch' | 'sea' | 'opal', Material> & { gemGlow: SpriteMaterial; flame: SpriteMaterial;
    tower: Material[]; octagon: Material; round: Material; beam: Material; stars: PointsMaterial; moon: SpriteMaterial;
    moonDisc: SpriteMaterial; seaGlint: Material };
  private readonly geo = {
    log: new CylinderGeometry(0.07, 0.07, 0.5, 9).rotateX(Math.PI / 2),
    leg: new BoxGeometry(0.06, 1.05, 0.06),
    beam: new BoxGeometry(0.06, 0.06, 0.4),
    wheel: new CylinderGeometry(0.08, 0.08, 0.04, 14).rotateZ(Math.PI / 2),
    line: new CylinderGeometry(0.012, 0.012, 1, 5).translate(0, -0.5, 0),
    basket: new CylinderGeometry(0.13, 0.1, 0.18, 12, 1, true),
    plinth: new BoxGeometry(0.44, 0.16, 0.36),
    torso: new CylinderGeometry(0.11, 0.07, 0.3, 6),
    head: new SphereGeometry(0.065, 10, 8),
    arm: new BoxGeometry(0.045, 0.22, 0.045),
    tail: new TorusGeometry(0.12, 0.05, 8, 14, Math.PI * 1.4),
    fluke: new ConeGeometry(0.08, 0.14, 4),
    conch: new ConeGeometry(0.04, 0.16, 8),
    coil: new TorusGeometry(0.17, 0.035, 6, 18).rotateX(Math.PI / 2),
    shank: new BoxGeometry(0.04, 0.7, 0.04),
    stock: new BoxGeometry(0.3, 0.04, 0.04),
    arms: new TorusGeometry(0.16, 0.025, 6, 12, Math.PI),
    bollard: new CylinderGeometry(0.08, 0.1, 0.4, 10),
    step: new BoxGeometry(0.7, 0.14, 0.15),
    block: new BoxGeometry(0.14, 0.09, 0.12),
    frameSide: new BoxGeometry(0.62, 0.05, 0.07),
    frameEnd: new BoxGeometry(0.07, 0.05, 0.62),
    hatch: new BoxGeometry(0.6, 0.04, 0.6),
    pitPlane: new PlaneGeometry(0.56, 0.56).rotateX(-Math.PI / 2),
    rail: new BoxGeometry(0.03, 0.5, 0.03),
    seaPatch: new PlaneGeometry(0.78, 0.42).rotateX(-Math.PI / 2),
    landing: new BoxGeometry(0.78, 0.05, 0.14),
    // a pear-cut stone: a teardrop turned on a lathe with few sides, flat-shaded into facets
    opal: new LatheGeometry(pearProfile(), 9).rotateZ(Math.PI / 2 - 0.35),
    rock: new DodecahedronGeometry(0.3, 0),
    sea: new CircleGeometry(4.2, 40).rotateX(-Math.PI / 2),
    base: new BoxGeometry(BASE_W, BASE_H, BASE_W).translate(0, BASE_H / 2, 0),
    parapet: new BoxGeometry(BASE_W + 0.15, 0.25, BASE_W + 0.15).translate(0, 0.125, 0),
    octagon: new CylinderGeometry(OCT_R * 0.92, OCT_R, OCT_H, 8).translate(0, OCT_H / 2, 0),
    round: new CylinderGeometry(ROUND_R * 0.95, ROUND_R, ROUND_H, 20).translate(0, ROUND_H / 2, 0),
    column: new CylinderGeometry(0.04, 0.04, 0.75, 6).translate(0, 0.375, 0),
    dome: new SphereGeometry(ROUND_R * 0.95, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    figure: new BoxGeometry(0.12, 0.42, 0.1).translate(0, 0.21, 0),
    beamCone: new ConeGeometry(2.6, BEAM_LENGTH, 20, 1, true).translate(0, -BEAM_LENGTH / 2, 0).rotateZ(Math.PI / 2),
  };

  constructor(private readonly palette: ThemePalette) {
    const p = palette;
    const k = this.parts = new KitParts(p);
    Object.values(this.geo).forEach((g) => k.keep(g));
    const a = (i: number) => p.accents[i] ?? p.wallLight;
    const standard = (opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
      k.keep(new MeshStandardMaterial({ roughness: 0.85, ...opts }));
    const tex = (draw: (ctx: CanvasRenderingContext2D) => void, size = 256) => k.keep(paint(draw, size));
    this.floor = standard({ map: k.keep(floorTexture(p)) });
    const top = standard({ map: tex((c) => drawLimestoneTop(c, p, 0, 0, 256, 256, 3)) });
    const block = (s: Material) => [s, s, top, top, s, s];
    const styles: [WallStyle, Material[]][] = [
      ['limestone', block(standard({ map: tex((c) => drawLimestoneFace(c, p, 0, 0, 256, 256, 1)) }))],
      ['window', block(standard({ map: tex((c) => drawWindowFace(c, p, 0, 0, 256, 256, 2)) }))],
      ['arch', block(standard({ map: tex((c) => drawArchFace(c, p, 0, 0, 256, 256, 4)) }))],
    ];
    for (const [style, mats] of styles) {
      this.walls.set(style, mats);
      this.seeThrough.set(style, k.seeThrough(mats));
    }
    const verdigris = mix(a(BRONZE), a(VERDIGRIS), 0.55);
    this.m = {
      stone: standard({ color: p.wallTop }),
      wood: standard({ color: mix(a(ROPE), p.wallMortar, 0.35) }),
      bark: standard({ color: mix(a(ROPE), p.wallMortar, 0.5) }),
      logEnd: standard({ map: tex((c) => logEnd(c, p), 64) }),
      bronze: standard({ color: verdigris, metalness: 0.6, roughness: 0.45 }),
      iron: standard({ color: mix(p.wallMortar, a(SEA), 0.25), metalness: 0.5, roughness: 0.6 }),
      rope: standard({ color: a(ROPE), roughness: 1 }),
      pit: k.keep(new MeshBasicMaterial({ color: p.pit })),
      hatch: standard({ color: mix(p.wellRim, p.parchment, 0.15) }),
      sea: standard({ color: a(SEA), roughness: 0.25, metalness: 0.2 }),
      opal: (() => {
        const fire = k.keep(opalTexture(p));
        return standard({ map: fire, emissiveMap: fire, emissive: '#ffffff', emissiveIntensity: 0.55,
          roughness: 0.15, metalness: 0.1, flatShading: true });
      })(),
      gemGlow: k.sprite(p.gemLight, 0.7),
      flame: k.sprite(p.lampFlame, 1),
      // The tower is far from every light, so it is painted lit by the moon (from
      // the west) and unlit by the scene's lights: MeshBasicMaterial.
      tower: towerMaterials(k, p),
      octagon: k.keep(new MeshBasicMaterial({ map: repeat(tex((c) => towerStone(c, p, 0.4, 3), 256), 3, 2), fog: false })),
      round: k.keep(new MeshBasicMaterial({ map: repeat(tex((c) => towerStone(c, p, 0.35, 3), 256), 3, 1), fog: false })),
      // Bright at the fire, fading out along its length (the cone's v runs base 0 to tip 1),
      // so the beam has no hard end.
      beam: k.keep(new MeshBasicMaterial({ color: p.lampFlame, map: k.keep(beamFade()), transparent: true, opacity: 0.12,
        blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false })),
      stars: k.keep(new PointsMaterial({ color: a(MOON), size: 2, sizeAttenuation: false, fog: false })),
      moon: k.sprite(a(MOON), 0.5),
      moonDisc: k.keep(new SpriteMaterial({ map: k.glow, color: mix(a(MOON), '#ffffff', 0.5), fog: false })), // round, not a square
      seaGlint: this.parts.additive(a(MOON), 0.12),
    };
  }

  wallMaterials(style: WallStyle, seeThrough: boolean): Material[] {
    const map = seeThrough ? this.seeThrough : this.walls;
    return map.get(style) ?? map.get('limestone')!;
  }

  /**
   * Every piece of furniture stands in front of a limestone slab that fills the
   * back of its cell (TH18), so a wall cell hides what lies behind it.
   */
  furniture(style: WallStyle, cell: SceneCell, scene: Scene, seeThrough: boolean): Piece {
    const slab = this.wallMaterials('limestone', seeThrough);
    let piece: Object3D;
    let depth = 0.4;
    let front = 0.12;
    switch (style) {
      case 'firewood': piece = this.firewood(cell); break;
      case 'hoist': piece = this.hoist(); break;
      case 'ropes': piece = this.ropes(); break;
      case 'stairs': piece = this.stairs(cell); depth = 0.3; front = 0.05; break;
      default: piece = new Group();
    }
    return { object: this.parts.backed(piece, cell, scene, slab, depth, front) };
  }

  /** An open trapdoor: a timber frame, the black hole with a ladder, the hatch thrown back. */
  well(): Piece {
    const g = new Group();
    const pit = new Mesh(this.geo.pitPlane, this.m.pit);
    pit.position.y = 0.012;
    g.add(pit);
    for (const side of [-1, 1]) {
      const s = this.parts.solid(this.geo.frameSide, this.m.wood);
      s.position.set(0, 0.025, side * 0.31);
      const e = this.parts.solid(this.geo.frameEnd, this.m.wood);
      e.position.set(side * 0.31, 0.025, 0);
      const rail = this.parts.solid(this.geo.rail, this.m.wood);
      rail.position.set(side * 0.12, 0.05, -0.2);
      g.add(s, e, rail);
    }
    const hinge = new Group();
    hinge.position.set(0, 0.05, -0.31);
    const hatch = this.parts.solid(this.geo.hatch, this.m.hatch);
    hatch.position.z = -0.3;
    hinge.rotation.x = -0.35; // thrown back past upright, resting open
    hinge.add(hatch);
    g.add(hinge);
    return { object: g };
  }

  loophole(cell: SceneCell): Piece {
    return this.parts.vortexPiece(cell);
  }

  /** Steps coming up out of the sea (the way up from the sunken city), moonlight on the water. */
  entrance(): Piece {
    const g = new Group();
    const water = new Mesh(this.geo.seaPatch, this.m.sea);
    water.position.set(0, 0.012, 0.25);
    const glint = new Mesh(this.geo.seaPatch, this.m.seaGlint);
    glint.position.set(0, 0.016, 0.25);
    glint.scale.set(0.5, 1, 0.4);
    g.add(water, glint);
    for (let k = 0; k < 3; k++) {
      const step = this.parts.solid(this.geo.landing, this.m.stone);
      step.position.set(0, 0.025 + (2 - k) * 0.03, -0.32 + k * 0.14);
      g.add(step);
    }
    const bollard = this.parts.solid(this.geo.bollard, this.m.stone);
    bollard.position.set(0.36, 0.2, -0.36);
    const coil = new Mesh(this.geo.coil, this.m.rope);
    coil.position.set(0.36, 0.05, -0.36);
    g.add(bollard, coil);
    return {
      object: g,
      animate: (time, motion) => { glint.position.x = motion ? Math.sin(time / 700) * 0.12 : 0; },
    };
  }

  /** The gate out: a limestone doorway with moonlight in it. */
  exit(cell: SceneCell, scene: Scene): Piece {
    const stone = this.walls.get('limestone')!;
    const g = new Group();
    g.add(this.parts.doorway(cell, scene, stone[0], stone[2]), this.parts.daylightPool());
    return { object: g };
  }

  /** Now and then a fallen block lies on the flagstones. */
  floorDetail(cell: SceneCell): Piece | null {
    if (cell.type !== 'FLOOR' || cellNoise(cell.x, cell.y, 86) > 0.06) return null;
    const b = this.parts.solid(this.geo.block, this.m.stone);
    b.position.set((cellNoise(cell.x, cell.y, 87) - 0.5) * 0.5, 0.045, (cellNoise(cell.x, cell.y, 88) - 0.5) * 0.5);
    b.rotation.y = cellNoise(cell.x, cell.y, 89) * Math.PI;
    return { object: b };
  }

  /** The sea opal: a pear-cut stone, green fire over deep blue with red flashes, softly glowing. */
  gem(): Object3D {
    const g = new Group();
    const stone = new Mesh(this.geo.opal, this.m.opal);
    stone.scale.set(1, 1, 0.6); // flatter than it is wide, as cut stones are
    g.add(stone);
    const halo = new Sprite(this.m.gemGlow);
    halo.scale.set(0.8, 0.8, 1);
    g.add(halo);
    return g;
  }

  /**
   * The Lighthouse of Pharos outside the maze (TH12), where pharosOf puts it:
   * its islet and the sea round it, the square base with Tritons on the corners
   * of its parapet, the octagon, the round tier, the lantern room with the
   * fire and a statue on the dome; the beam turning; the stars and the moon.
   */
  landmark(scene: Scene): Landmark3D | null {
    const at = pharosOf(scene);
    if (!at) {
      return null;
    }
    const g = new Group();
    const tower = new Group();
    tower.position.set(at.x, 0, at.y);
    tower.scale.setScalar(TOWER_SCALE);
    const sea = new Mesh(this.geo.sea, this.m.sea);
    sea.position.y = -0.02;
    tower.add(sea);
    for (let i = 0; i < 12; i++) {
      const r = new Mesh(this.geo.rock, this.m.stone);
      const a = (i / 12) * Math.PI * 2;
      r.position.set(Math.cos(a) * 1.65, 0.05, Math.sin(a) * 1.65);
      r.scale.setScalar(0.6 + cellNoise(i, 0, 90) * 0.7);
      r.rotation.set(cellNoise(i, 1, 90) * 3, cellNoise(i, 2, 90) * 3, 0);
      tower.add(r);
    }
    tower.add(new Mesh(this.geo.base, this.m.tower));
    const parapet = new Mesh(this.geo.parapet, this.m.tower);
    parapet.position.y = BASE_H;
    tower.add(parapet);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const t = this.triton();
      t.position.set(x * (BASE_W / 2 - 0.15), BASE_H + 0.25, z * (BASE_W / 2 - 0.15));
      t.scale.setScalar(1.6);
      t.rotation.y = Math.atan2(x, z); // facing out from the corner
      tower.add(t);
    }
    const octagon = new Mesh(this.geo.octagon, this.m.octagon);
    octagon.position.y = BASE_H + 0.25;
    const round = new Mesh(this.geo.round, this.m.round);
    round.position.y = BASE_H + 0.25 + OCT_H;
    tower.add(octagon, round);
    const roomY = BASE_H + 0.25 + OCT_H + ROUND_H;
    for (let i = 0; i < 6; i++) {
      const c = new Mesh(this.geo.column, this.m.octagon);
      const a = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(a) * ROUND_R * 0.85, roomY, Math.sin(a) * ROUND_R * 0.85);
      tower.add(c);
    }
    const dome = new Mesh(this.geo.dome, this.m.round);
    dome.position.y = roomY + 0.75;
    const statue = new Mesh(this.geo.figure, this.m.bronze);
    statue.position.y = roomY + 0.75 + ROUND_R * 0.9;
    tower.add(dome, statue);
    const flames = [3.2, 1.4, 0.8].map((size) => {
      const f = new Sprite(this.m.flame);
      f.position.y = FIRE_Y;
      f.scale.set(size, size, 1);
      tower.add(f);
      return f;
    });
    // The beam: a cone of light turning round the fire, aimed down so it falls on
    // the maze, with a real spotlight inside it that lights the walls and floor
    // it sweeps over. Only cells already built (seen) are there to be lit.
    const cx = scene.width / 2;
    const cz = scene.height / 2;
    const reach = Math.hypot(cx - at.x, cz - at.y); // from the tower to the middle of the maze
    const tilt = Math.atan2(FIRE_Y * TOWER_SCALE, reach);
    const beam = new Group();
    beam.position.y = FIRE_Y;
    const cone = new Mesh(this.geo.beamCone, this.m.beam);
    cone.rotation.z = -tilt;
    cone.scale.x = Math.min(1, (Math.hypot(reach, FIRE_Y) * 1.25) / BEAM_LENGTH); // ends just past the ground it lights
    const spot = new SpotLight(this.palette.lampFlame, BEAM_POWER, 0, BEAM_ANGLE, 0.6, 0);
    const aim = new Object3D();
    aim.position.set(reach, -FIRE_Y, 0);
    spot.target = aim;
    beam.add(cone, spot, aim);
    tower.add(beam);
    g.add(tower);
    // The sky round the maze: stars and the moon, far out over the sea beyond the tower.
    g.add(this.stars(cx, cz));
    const out = new Vector2(at.x - cx, at.y - cz).normalize();
    for (const [mat, size] of [[this.m.moon, 14], [this.m.moonDisc, 3]] as const) {
      const moon = new Sprite(mat);
      moon.position.set(cx + out.x * 60 + out.y * 25, 30, cz + out.y * 60 - out.x * 25);
      moon.scale.set(size, size, 1);
      g.add(moon);
    }
    return {
      object: g,
      top: { x: at.x, y: FIRE_Y * TOWER_SCALE - 2, z: at.y },
      animate: (time, motion) => {
        beam.rotation.y = motion ? -time * BEAM_SPEED : 0.8;
        const f = motion ? 0.88 + 0.12 * Math.sin(time / 80) * Math.sin(time / 31) : 1;
        flames.forEach((fl, i) => fl.scale.setScalar([3.2, 1.4, 0.8][i] * f));
      },
    };
  }

  dispose(): void {
    this.sky?.points.geometry.dispose();
    this.parts.dispose();
  }

  /** Logs stacked for the beacon, ends towards the open side: rows of 4, 3 and 2. */
  private firewood(cell: SceneCell): Group {
    const g = new Group();
    const mats = [this.m.bark, this.m.logEnd, this.m.logEnd];
    [4, 3, 2].forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const log = this.parts.solid(this.geo.log, mats);
        log.position.set((i - (n - 1) / 2) * 0.15, 0.07 + row * 0.125, (cellNoise(cell.x + i, cell.y + row, 91) - 0.5) * 0.06);
        log.rotation.z = cellNoise(cell.x, i + row * 5, 92) * Math.PI;
        g.add(log);
      }
    });
    return g;
  }

  /** A timber A-frame with a pulley, the rope down to a basket of fuel. */
  private hoist(): Group {
    const g = new Group();
    for (const side of [-1, 1]) {
      const leg = this.parts.solid(this.geo.leg, this.m.wood);
      leg.position.set(side * 0.2, 0.5, 0);
      leg.rotation.z = -side * 0.35;
      g.add(leg);
    }
    const arm = this.parts.solid(this.geo.beam, this.m.wood);
    arm.position.set(0, 0.98, 0.15);
    const wheel = this.parts.solid(this.geo.wheel, this.m.bronze);
    wheel.position.set(0, 0.94, 0.32);
    const rope = new Mesh(this.geo.line, this.m.rope);
    rope.position.set(0, 0.92, 0.4);
    rope.scale.y = 0.5;
    const basket = this.parts.solid(this.geo.basket, this.m.wood);
    basket.position.set(0, 0.33, 0.4);
    g.add(arm, wheel, rope, basket);
    return g;
  }

  /** A bronze Triton on a plinth, green with age: tail coiled, conch raised to his lips. */
  private triton(): Group {
    const g = new Group();
    const plinth = this.parts.solid(this.geo.plinth, this.m.stone);
    plinth.position.y = 0.08;
    const tail = this.parts.solid(this.geo.tail, this.m.bronze);
    tail.rotation.set(Math.PI / 2, 0, 0.3);
    tail.position.y = 0.24;
    const fluke = this.parts.solid(this.geo.fluke, this.m.bronze);
    fluke.position.set(0.14, 0.4, -0.06);
    fluke.rotation.z = -0.6;
    const torso = this.parts.solid(this.geo.torso, this.m.bronze);
    torso.position.y = 0.48;
    const head = this.parts.solid(this.geo.head, this.m.bronze);
    head.position.y = 0.7;
    const up = this.parts.solid(this.geo.arm, this.m.bronze);
    up.position.set(0.12, 0.66, 0.05);
    up.rotation.z = 0.9;
    const down = this.parts.solid(this.geo.arm, this.m.bronze);
    down.position.set(-0.13, 0.44, 0);
    down.rotation.z = -0.2;
    const conch = this.parts.solid(this.geo.conch, this.m.bronze);
    conch.position.set(0.1, 0.8, 0.06);
    conch.rotation.z = -1.1;
    g.add(plinth, tail, fluke, torso, head, up, down, conch);
    return g;
  }

  /** A coil of rope, an anchor leaning on the wall, a mooring post. */
  private ropes(): Group {
    const g = new Group();
    for (let k = 0; k < 4; k++) {
      const c = new Mesh(this.geo.coil, this.m.rope);
      c.position.set(0.05, 0.035 + k * 0.05, 0.05);
      c.scale.setScalar(1 - k * 0.12);
      g.add(c);
    }
    const anchor = new Group();
    const shank = this.parts.solid(this.geo.shank, this.m.iron);
    shank.position.y = 0.35;
    const stock = this.parts.solid(this.geo.stock, this.m.iron);
    stock.position.y = 0.6;
    const arms = this.parts.solid(this.geo.arms, this.m.iron);
    arms.rotation.z = Math.PI;
    arms.position.y = 0.16;
    anchor.add(shank, stock, arms);
    anchor.position.set(-0.25, 0, -0.12);
    anchor.rotation.x = -0.3; // leaning back on the wall
    const post = this.parts.solid(this.geo.bollard, this.m.stone);
    post.position.set(0.3, 0.2, 0.1);
    g.add(anchor, post);
    return g;
  }

  /** Stone steps climbing towards the wall and breaking off, a fallen block at the foot. */
  private stairs(cell: SceneCell): Group {
    const g = new Group();
    const steps = 5 + Math.floor(cellNoise(cell.x, cell.y, 93) * 2);
    for (let k = 0; k < steps; k++) {
      const s = this.parts.solid(this.geo.step, this.m.stone);
      s.scale.y = k + 1; // each step a solid block from the floor
      s.position.set(0, ((k + 1) * 0.14) / 2, 0.25 - k * 0.12);
      g.add(s);
    }
    const fallen = this.parts.solid(this.geo.block, this.m.stone);
    fallen.position.set(0.28, 0.045, 0.32);
    fallen.rotation.y = 0.5;
    g.add(fallen);
    return g;
  }

  /** Stars on a dome round the maze, placed by hash (no Math.random()); made once per maze size. */
  private stars(cx: number, cz: number): Points {
    const key = `${cx},${cz}`;
    if (this.sky?.key === key) {
      return this.sky.points;
    }
    const n = 400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = cellNoise(i, 0, 94) * Math.PI * 2;
      const up = 0.08 + cellNoise(i, 1, 94) * 1.3; // above the horizon
      pos[i * 3] = cx + Math.cos(a) * Math.cos(up) * 90;
      pos[i * 3 + 1] = Math.sin(up) * 90;
      pos[i * 3 + 2] = cz + Math.sin(a) * Math.cos(up) * 90;
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    this.sky?.points.geometry.dispose();
    this.sky = { key, points: new Points(geo, this.m.stars) };
    return this.sky.points;
  }
}

/** A teardrop's outline for the lathe: rounded at the bottom, pointed at the top (about 0.3 long). */
function pearProfile(): Vector2[] {
  return [[0, -0.1], [0.07, -0.085], [0.1, -0.04], [0.095, 0.02], [0.07, 0.08], [0.035, 0.15], [0, 0.2]]
    .map(([x, y]) => new Vector2(x, y));
}

/**
 * The opal's play of colour as a texture: deep blue, patches of green fire, a
 * flash of deep red, laid out by hash (no Math.random()).
 */
function opalTexture(p: ThemePalette): Texture {
  return paint((ctx) => {
    ctx.fillStyle = p.gemDark;
    ctx.fillRect(0, 0, 128, 128);
    const patches: [string, number][] = [[p.gem, 9], ['#1d3fb0', 4], [p.gemLight, 3], [p.accents[OPAL_RED] ?? p.gemDark, 2]];
    let k = 0;
    for (const [colour, n] of patches) {
      for (let i = 0; i < n; i++, k++) {
        const x = cellNoise(k, 0, 97) * 128;
        const y = cellNoise(k, 1, 97) * 128;
        const r = 12 + cellNoise(k, 2, 97) * 26;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, alpha(colour, 0.9));
        g.addColorStop(1, alpha(colour, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }, 128);
}

function paint(draw: (ctx: CanvasRenderingContext2D) => void, size: number): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  draw(ctx);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** The cut end of a log: pale wood, growth rings, bark round it. */
function logEnd(ctx: CanvasRenderingContext2D, p: ThemePalette): void {
  const rope = p.accents[ROPE] ?? p.wallTop;
  ctx.fillStyle = mix(rope, p.wallMortar, 0.5);
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = mix(rope, p.parchment, 0.35);
  ctx.beginPath();
  ctx.arc(32, 32, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = alpha(p.wallMortar, 0.4);
  ctx.lineWidth = 2;
  for (const r of [7, 14, 21]) {
    ctx.beginPath();
    ctx.arc(32, 32, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * Tower stone painted as the moon lights it: courses of blocks, small windows,
 * a few lit from inside by the fire's keepers.
 *
 * @param light how lit this face is (0 dark .. 1 full moonlight)
 * @param windows windows per row
 */
function towerStone(ctx: CanvasRenderingContext2D, p: ThemePalette, light: number, windows: number): void {
  const moon = p.accents[MOON] ?? p.wallLight;
  // Night stone: dark, with the moon's cold light on it in proportion to `light`.
  ctx.fillStyle = mix(mix(p.wallFace, p.pit, 0.55), mix(p.wallTop, moon, 0.2), light * 0.7);
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = alpha(p.pit, 0.35);
  ctx.lineWidth = 2;
  for (let k = 1; k < 16; k++) { // courses, and staggered joints
    ctx.beginPath();
    ctx.moveTo(0, k * 16);
    ctx.lineTo(256, k * 16);
    ctx.stroke();
    for (let j = 0; j < 6; j++) {
      const x = ((j + (k % 2) * 0.5) * 256) / 6;
      ctx.beginPath();
      ctx.moveTo(x, k * 16);
      ctx.lineTo(x, k * 16 - 16);
      ctx.stroke();
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < windows; col++) {
      const lit = cellNoise(row, col + windows, 95) < 0.35;
      ctx.fillStyle = lit ? alpha(p.accents[FIRE] ?? p.lampFlame, 0.9) : p.pit;
      ctx.fillRect(((col + 0.45) * 256) / windows, 50 + row * 128, 8, 20);
    }
  }
}

/** The square base's six faces: lit on the west (moonward) side, dark on the east, a door on the south. */
function towerMaterials(k: KitParts, p: ThemePalette): Material[] {
  const face = (light: number, door: boolean) => {
    const tex = paint((ctx) => {
      towerStone(ctx, p, light, 4);
      if (door) {
        ctx.fillStyle = p.pit;
        ctx.fillRect(116, 226, 24, 30);
        ctx.beginPath();
        ctx.arc(128, 226, 12, Math.PI, 0);
        ctx.fill();
      }
    }, 256);
    return k.keep(new MeshBasicMaterial({ map: k.keep(tex), fog: false }));
  };
  const top = k.keep(new MeshBasicMaterial({ color: mix(p.wallTop, p.pit, 0.3), fog: false }));
  // box face order: +x, -x, +y, -y, +z, -z
  return [face(0.15, false), face(0.7, false), top, top, face(0.45, true), face(0.35, false)];
}

/** Sets how often a texture repeats across a face (the tower's tiers are big). */
function repeat(tex: Texture, x: number, y: number): Texture {
  tex.repeat.set(x, y);
  return tex;
}

/** A strip from black (the cone's wide end) to white (its tip at the fire): with additive blending, a fade. */
function beamFade(): Texture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  const g = ctx.createLinearGradient(0, 64, 0, 0); // canvas bottom is v = 0, the wide end
  g.addColorStop(0, '#000000');
  g.addColorStop(0.6, '#555555');
  g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 64);
  return new CanvasTexture(c);
}
