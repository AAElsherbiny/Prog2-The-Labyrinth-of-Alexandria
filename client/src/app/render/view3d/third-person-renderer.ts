import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, Box3, BoxGeometry, BufferAttribute, BufferGeometry, Color,
  CylinderGeometry, Group, HemisphereLight, InstancedMesh, Material, Matrix4, Mesh, MeshStandardMaterial, Object3D,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, PointsMaterial, SRGBColorSpace, Scene as World,
  Sprite, SpriteMaterial, Texture, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Direction, PositionDto } from '../../models';
import { ThemeDefinition } from '../../theme/theme';
import { BoardRenderer, RendererOptions } from '../board-renderer';
import { painterFor } from '../canvas2d/painter-registry';
import { FURNITURE, TilePainter, WallDecoration, WallStyle } from '../canvas2d/tile-painter';
import { facingOf } from '../enemy-facing';
import { HeroMotion, HeroPose } from '../hero-motion';
import { Scene, SceneCell, cellAt, cellNoise } from '../scene';
import { Lamp, Piece, ThemeKit3D, WALL_H } from './kit';
import { kitFor } from './kit-registry';
import { decalTexture, glowTexture } from './textures';
import { Water } from './water';

/** Chase camera: how far behind the hero, how high, and how far ahead it looks (cells). */
const CAMERA_BACK = 2.3;
const CAMERA_HEIGHT = 2.7;
const LOOK_AHEAD = 1.6;
const FIELD_OF_VIEW = 55;
const STEP_MS = 220;
/** Lantern brightness (Three.js units: candela). */
const LANTERN_POWER = 4.5;
/**
 * Looking up at a landmark (TH12): when the hero faces it from near, the
 * camera drops by up to CAMERA_DROP, its look point rises by up to LOOK_LIFT
 * and its field of view widens by up to FOV_WIDEN degrees, so it looks up over
 * the hero's shoulder (his upper body stays in view) at the whole tower.
 * Full within LIFT_NEAR cells of it, LOOK_UP_FAR beyond LIFT_FAR, none when facing away.
 */
const LOOK_LIFT = 1.9;
const CAMERA_DROP = 1.2;
const FOV_WIDEN = 10;
const LIFT_NEAR = 10;
const LIFT_FAR = 13;
/** How much the camera looks up at the landmark from further than LIFT_FAR (0..1). */
const LOOK_UP_FAR = 0.65;
/** Lamps and candles nearest the hero that get a real light (the rest only glow). */
const LAMP_LIGHTS = 4;
/** Brightness of explored-but-not-lit cells, relative to lit ones. */
const EXPLORED_TINT = 0.5;

const YAW: Record<Direction, number> = { DOWN: 0, RIGHT: Math.PI / 2, UP: Math.PI, LEFT: -Math.PI / 2 };

/** A lamp placed in the world, with the flame's resting size for the flicker. */
interface PlacedLamp extends Lamp {
  base: number;
}

/**
 * The 3D view, a third-person camera behind the hero (TH4, TH17), built with
 * Three.js. This class does what every theme shares: camera, lantern and lamp
 * lights, fog of war, see-through walls, characters, wall decals, animation.
 * What a theme looks like (its walls in each style, furniture, props, gem) comes
 * from the theme's kit (TH20, kit.ts).
 *
 * Fog: hidden cells are not built at all, explored cells are built darker, and
 * the hero's lantern is a real point light whose reach comes from the cells
 * the server marked VISIBLE (Scene.lanternRadius). Walls just behind the hero,
 * between him and the camera, turn see-through so he is never hidden.
 */
export class ThirdPersonRenderer implements BoardRenderer {
  private readonly painter: TilePainter;
  private readonly kit: ThemeKit3D;
  private readonly motion: HeroMotion;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 120);
  private readonly target = new Vector3();
  private renderer: WebGLRenderer | null = null;
  private host: HTMLElement | null = null;
  private frameId = 0;
  private readonly startedAt = performance.now();

  private readonly terrain = new Group();
  private readonly props = new Group();
  private readonly heroRig = new Group();
  private readonly heroBody = new Group();
  private readonly lanternLight: PointLight;
  private readonly lampLights: PointLight[] = [];
  private readonly exitLights: PointLight[] = [];
  private readonly dust: Points;
  /** The sunken theme's water; null on dry themes. */
  private readonly water: Water | null;
  private readonly swims: boolean;
  private enemyTemplate: Object3D | null = null;
  private enemies: Object3D[] = [];
  private gems: Object3D[] = [];
  private lamps: PlacedLamp[] = [];
  /** The landmark's top (TH12), and how far the camera looks up at it now (0 not at all .. 1 fully). */
  private landmarkTop: Vector3 | null = null;
  private lookUp = 0;
  private animators: ((time: number, motion: boolean) => void)[] = [];

  private scene: Scene | null = null;
  private previousEnemies: PositionDto[] = [];
  private enemyFacing: Direction[] = [];
  private heroYaw = 0;
  private heading: Direction = 'DOWN';
  /** The camera's current yaw; it eases towards YAW[heading]. */
  private cameraYaw = 0;

  private readonly glow: Texture = glowTexture();
  /** The halo round a glowing enemy (the ghost); null when the enemy does not glow. */
  private enemyHalo: SpriteMaterial | null = null;
  private readonly flame: SpriteMaterial;
  private readonly decals = new Map<WallDecoration, Material>();
  private readonly geo = {
    wall: new BoxGeometry(1, WALL_H, 1),
    floor: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    decal: new PlaneGeometry(0.86, 0.86 * WALL_H),
  };

  /**
   * @param theme the theme to draw
   * @param options shared renderer options
   */
  constructor(private readonly theme: ThemeDefinition, private readonly options: RendererOptions) {
    this.painter = painterFor(theme);
    this.kit = kitFor(theme);
    this.motion = new HeroMotion(options.reducedMotion ? 0 : STEP_MS);
    const p = theme.palette;
    this.flame = new SpriteMaterial({ map: this.glow, color: p.lampFlame, blending: AdditiveBlending, depthWrite: false });

    this.swims = theme.heroMotion === 'swim';
    this.world.background = new Color(theme.atmosphere?.water ?? p.background);
    this.water = theme.atmosphere ? new Water(this.world, theme.atmosphere, p.exitLight, this.glow) : null;
    // Underwater the water itself is dim: less ambient light, a cold sky, so the
    // lantern and the shafts from the surface do the lighting (TH22).
    const water = !!theme.atmosphere;
    this.world.add(new AmbientLight(water ? p.exitLight : p.lanternGlow, water ? 0.04 : 0.18));
    this.world.add(new HemisphereLight(water ? p.exitLight : p.wallLight, p.pit, water ? 0.08 : 0.25));
    this.world.add(this.terrain, this.props, this.heroRig);

    this.lanternLight = new PointLight(p.lantern, LANTERN_POWER, 4, 1.3);
    this.lanternLight.castShadow = true;
    this.lanternLight.shadow.mapSize.set(1024, 1024);
    this.lanternLight.shadow.bias = -0.004;
    this.lanternLight.shadow.radius = 4;
    // The light sits above the hero's head, as if the lantern were held up. A point
    // light right at the hand would sit inside the model and burn it white, and it
    // could not reach the wall tops. The visible lantern mesh stays in the hand.
    this.lanternLight.position.set(0.12, 1.5, 0.1);
    this.heroRig.add(this.lanternLight);
    this.heroBody.add(this.lanternMesh());
    this.heroRig.add(this.heroBody);

    for (let i = 0; i < LAMP_LIGHTS; i++) {
      const l = new PointLight(p.lampFlame, 0, 2.6, 1.6);
      this.lampLights.push(l);
      this.world.add(l);
    }
    for (let i = 0; i < 2; i++) {
      const l = new PointLight(p.exitLight, 0, 3, 1.4);
      this.exitLights.push(l);
      this.world.add(l);
    }
    this.dust = this.createDust();
    this.heroRig.add(this.dust);
  }

  async mount(host: HTMLElement): Promise<void> {
    this.host = host;
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.domElement.className = 'maze-canvas';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', `${this.theme.title}, 3D view behind the explorer`);
    host.appendChild(renderer.domElement);
    this.renderer = renderer;

    const loader = new GLTFLoader();
    const [hero, enemy] = await Promise.all([
      loader.loadAsync(this.theme.hero.model),
      loader.loadAsync(this.theme.enemy.model),
    ]);
    this.heroBody.add(standUp(hero.scene, this.theme.hero.height, this.theme.hero.modelYaw, this.theme.hero));
    this.enemyTemplate = standUp(enemy.scene, this.theme.enemy.height, this.theme.enemy.modelYaw, this.theme.enemy);
    if (this.theme.enemy.glow) { // a faint halo round a glowing enemy (the ghost)
      this.enemyHalo = new SpriteMaterial({
        map: this.glow, color: this.theme.enemy.glow, blending: AdditiveBlending, depthWrite: false, opacity: 0.3,
      });
      const halo = new Sprite(this.enemyHalo);
      halo.position.y = this.theme.enemy.height * 0.55;
      halo.scale.set(1.6, 1.6, 1);
      this.enemyTemplate.add(halo);
    }
    this.resize();
    this.frameId = requestAnimationFrame(this.frame);
  }

  update(scene: Scene): void {
    this.enemyFacing = facingOf(scene.enemies, this.previousEnemies, this.enemyFacing);
    this.previousEnemies = scene.enemies;
    const first = this.scene === null;
    this.scene = scene;
    this.motion.moveTo(scene.hero, performance.now());
    if (first) {
      this.target.set(scene.hero.x + 0.5, 0, scene.hero.y + 0.5);
      this.cameraYaw = YAW[this.heading];
      this.heroYaw = this.cameraYaw;
    }
    this.lanternLight.distance = scene.lanternRadius + 1.8;
    this.buildTerrain(scene);
    this.placeEnemies(scene);
    this.placeGems(scene);
  }

  setHeading(heading: Direction): void {
    if (heading === this.heading) {
      return;
    }
    this.heading = heading;
    if (this.scene) {
      this.buildTerrain(this.scene); // which walls turn see-through depends on the heading
    }
  }

  resize(): void {
    if (!this.host || !this.renderer) {
      return;
    }
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  destroy(): void {
    cancelAnimationFrame(this.frameId);
    this.clear(this.terrain);
    this.clear(this.props);
    Object.values(this.geo).forEach((g) => g.dispose());
    this.decals.forEach((m) => disposeMaterial(m));
    this.flame.dispose();
    this.glow.dispose();
    this.kit.dispose();
    this.water?.dispose();
    this.enemyHalo?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    this.host = null;
  }

  private readonly frame = (now: number): void => {
    this.frameId = requestAnimationFrame(this.frame);
    if (!this.renderer || !this.scene) {
      return;
    }
    const time = now - this.startedAt;
    const moving = !this.options.reducedMotion;
    const pose = this.motion.poseAt(now);
    this.poseHero(pose, moving);

    // The camera glides after the hero and swings round to the heading
    // (or jumps there, with reduced motion).
    const goal = new Vector3(pose.x + 0.5, 0, pose.y + 0.5);
    this.target.lerp(goal, moving ? 0.15 : 1);
    this.cameraYaw += shortestTurn(this.cameraYaw, YAW[this.heading]) * (moving ? 0.14 : 1);
    const ahead = new Vector3(Math.sin(this.cameraYaw), 0, Math.cos(this.cameraYaw));
    this.lookUp += (this.lookUpAtLandmark(ahead) - this.lookUp) * (moving ? 0.05 : 1);
    this.camera.position.copy(this.target).addScaledVector(ahead, -CAMERA_BACK)
      .setY(CAMERA_HEIGHT - CAMERA_DROP * this.lookUp);
    this.camera.lookAt(this.target.clone().addScaledVector(ahead, LOOK_AHEAD).setY(0.3 + LOOK_LIFT * this.lookUp));
    const fov = FIELD_OF_VIEW + FOV_WIDEN * this.lookUp;
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    const flicker = moving ? 1 + 0.06 * Math.sin(time / 70) * Math.sin(time / 23) : 1;
    this.lanternLight.intensity = LANTERN_POWER * flicker;
    this.lamps.forEach((l, i) => {
      const f = moving ? 0.85 + 0.15 * Math.sin((time + l.phase) / 90) * Math.sin((time + l.phase) / 37) : 1;
      l.flame.scale.set(l.base * f, l.base * f, 1);
      const light = this.lampLights[i];
      if (light) {
        light.intensity = 2.2 * f;
      }
    });
    this.animators.forEach((animate) => animate(time, moving));
    this.gems.forEach((g, i) => {
      g.rotation.y = moving ? time / 900 + i : 0;
      g.position.y = moving ? 0.32 + Math.sin(time / 380 + i) * 0.04 : 0.32;
    });
    this.enemies.forEach((e, i) => {
      e.rotation.z = moving ? Math.sin(time / 300 + i * 1.7) * 0.03 : 0;
      if (this.water) {
        e.position.y = 0.12 + (moving ? Math.sin(time / 520 + i * 2.1) * 0.05 : 0); // drifting above the sand
      } else if (this.theme.enemy.glow) {
        e.position.y = 0.1 + (moving ? Math.sin(time / 600 + i * 2.1) * 0.06 : 0); // a ghost hovers
      }
    });
    this.water?.update(time, moving, this.heroRig.position, this.heroBody.position.y + this.theme.hero.height);
    const positions = this.dust.geometry.getAttribute('position') as BufferAttribute;
    if (moving) {
      for (let i = 0; i < positions.count; i++) {
        positions.setY(i, (cellNoise(i, 1, 2) * 1.6 + time / 9000 * (0.3 + cellNoise(i, 3, 4))) % 1.6);
      }
      positions.needsUpdate = true;
    }
    this.renderer.render(this.world, this.camera);
  };

  /**
   * Moves the hero model, with a small bob while walking. He faces the heading,
   * so a step back is walked backwards, as in most third-person games.
   */
  private poseHero(pose: HeroPose, moving: boolean): void {
    this.heroRig.position.set(pose.x + 0.5, 0, pose.y + 0.5);
    const delta = shortestTurn(this.heroYaw, YAW[this.heading]);
    this.heroYaw += moving ? delta * 0.25 : delta;
    this.heroBody.rotation.y = this.heroYaw;
    if (this.swims) {
      // Floating above the sand, bobbing, leaning into the stroke while he moves.
      const time = performance.now() - this.startedAt;
      this.heroBody.position.y = 0.12 + (moving ? Math.sin(time / 520) * 0.05 : 0);
      this.heroBody.rotation.x = pose.moving && moving ? 0.3 : 0.08;
      return;
    }
    this.heroBody.position.y = pose.moving && moving ? Math.abs(Math.sin(pose.progress * Math.PI * 2)) * 0.05 : 0;
    this.heroBody.rotation.x = pose.moving && moving ? 0.06 : 0;
  }

  /**
   * Rebuilds the visible maze. Runs once per turn (and when the heading
   * changes), so it can be simple: walls are grouped by style into one
   * InstancedMesh each, and the kit builds everything else.
   */
  private buildTerrain(scene: Scene): void {
    this.clear(this.terrain);
    this.clear(this.props);
    this.lamps = [];
    this.animators = [];
    const mark = this.kit.landmark?.(scene) ?? null;
    if (mark) {
      this.props.add(mark.object);
      if (mark.animate) this.animators.push(mark.animate);
    }
    this.landmarkTop = mark ? new Vector3(mark.top.x, mark.top.y, mark.top.z) : null;
    const known = scene.cells.filter((c): c is SceneCell => c !== null);
    const walls = known.filter((c) => c.type === 'WALL');
    const ground = known.filter((c) => c.type !== 'WALL');
    const hero = scene.hero;
    // Walls one or two cells behind the hero, roughly in line, stand between him and the camera.
    const fx = Math.round(Math.sin(YAW[this.heading]));
    const fz = Math.round(Math.cos(YAW[this.heading]));
    const inFront = (c: SceneCell) => {
      const dx = c.x - hero.x;
      const dy = c.y - hero.y;
      const along = dx * fx + dy * fz; // negative = behind the hero
      const across = Math.abs(dx * fz - dy * fx);
      return along <= -1 && along >= -2 && across <= 1;
    };

    // Walls by style; furniture stands on a floor tile instead of being a block.
    const blocks = new Map<string, SceneCell[]>();
    const furniture: [SceneCell, WallStyle][] = [];
    for (const c of walls) {
      const style = this.painter.wallStyle(c, scene);
      if (FURNITURE.has(style)) {
        furniture.push([c, style]);
        continue;
      }
      const key = `${style}|${inFront(c) ? 'see' : 'solid'}`;
      blocks.set(key, [...(blocks.get(key) ?? []), c]);
    }
    this.terrain.add(this.instanced(this.geo.floor, this.kit.floor, [...ground, ...furniture.map(([c]) => c)], 0, true));
    for (const [key, cells] of blocks) {
      const [style, see] = key.split('|') as [WallStyle, string];
      const seeThrough = see === 'see';
      this.terrain.add(this.instanced(this.geo.wall, this.kit.wallMaterials(style, seeThrough), cells, WALL_H / 2, !seeThrough));
      if (!seeThrough && this.kit.wallExtras) { // nothing growing on the walls that must stay see-through
        for (const c of cells) {
          const extra = this.kit.wallExtras(style, c, scene);
          if (extra) this.place(extra, c);
        }
      }
    }
    for (const [c, style] of furniture) {
      this.place(this.kit.furniture(style, c, scene, inFront(c)), c);
    }
    for (const c of walls) {
      this.decorate(scene, c, inFront(c));
    }

    let exits = 0;
    for (const c of ground) {
      const piece = c.type === 'WELL' ? this.kit.well(c, scene)
        : c.type === 'LOOPHOLE' ? this.kit.loophole(c, scene)
        : c.type === 'ENTRANCE' ? this.kit.entrance(c, scene)
        : c.type === 'EXIT' ? this.kit.exit(c, scene)
        : this.kit.floorDetail(c);
      if (piece) {
        this.place(piece, c);
      }
      if (c.type === 'EXIT') {
        const light = this.exitLights[exits++];
        if (light) {
          light.position.set(c.x + 0.5, 0.9, c.y + 0.5);
          light.intensity = c.lit ? 3 : 1.2;
        }
      }
    }
    this.exitLights.forEach((l, i) => { if (i >= exits) l.intensity = 0; });

    // Story mode's secret (EG1 to EG3), once its cell has been seen.
    const secret = scene.secret;
    const secretCell = secret ? cellAt(scene, secret.x, secret.y) : null;
    if (secret && secretCell && this.kit.secret) {
      const piece = this.kit.secret(secret, secretCell, scene);
      if (piece) this.place(piece, secretCell);
    }

    // Real light only for the lamps nearest the hero; the others just glow.
    this.lamps.sort((a, b) =>
      a.position.distanceToSquared(this.heroRig.position) - b.position.distanceToSquared(this.heroRig.position));
    this.lampLights.forEach((light, i) => {
      const lamp = this.lamps[i];
      light.visible = !!lamp;
      if (lamp) light.position.copy(lamp.position);
    });
  }

  /** Puts a kit piece on its cell and registers its animation and lamps. */
  /**
   * How much the camera should look up at the landmark (TH12): 1 when it faces
   * the landmark squarely from near, part way from further away, less when
   * facing it at an angle, 0 when facing away or with no landmark.
   *
   * @param ahead the direction the camera looks, on the ground
   * @returns 0 to 1
   */
  private lookUpAtLandmark(ahead: Vector3): number {
    if (!this.landmarkTop) {
      return 0;
    }
    const to = new Vector3(this.landmarkTop.x - this.target.x, 0, this.landmarkTop.z - this.target.z);
    const distance = to.length();
    const facing = to.normalize().dot(ahead); // 1 straight at it
    const turned = Math.min(1, Math.max(0, (facing - 0.75) / 0.2));
    // From anywhere, facing it lifts the view part way (its fire and upper tiers
    // show over the walls); near it, all the way.
    const near = Math.min(1, Math.max(0, (LIFT_FAR - distance) / (LIFT_FAR - LIFT_NEAR)));
    return turned * (LOOK_UP_FAR + (1 - LOOK_UP_FAR) * near);
  }

  private place(piece: Piece, c: SceneCell): void {
    const offset = new Vector3(c.x + 0.5, 0, c.y + 0.5);
    piece.object.position.add(offset);
    this.props.add(piece.object);
    if (piece.animate) {
      this.animators.push(piece.animate);
    }
    for (const lamp of piece.lamps ?? []) {
      this.lamps.push({ ...lamp, position: lamp.position.clone().add(offset), base: lamp.flame.scale.x });
    }
  }

  /** One InstancedMesh for many cells: one draw call, darker where only explored. */
  private instanced(geometry: BufferGeometry, material: Material | Material[], cells: SceneCell[], y: number,
                    shadows: boolean): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, Math.max(1, cells.length));
    mesh.count = cells.length;
    mesh.castShadow = shadows && y > 0;
    mesh.receiveShadow = true;
    const m = new Matrix4();
    const color = new Color();
    cells.forEach((c, i) => {
      m.makeTranslation(c.x + 0.5, y, c.y + 0.5);
      mesh.setMatrixAt(i, m);
      const shade = (c.lit ? 1 : EXPLORED_TINT) * (0.88 + cellNoise(c.x, c.y, 1) * 0.2);
      mesh.setColorAt(i, color.setScalar(shade));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }

  /**
   * The theme's decoration (carving, painting, ladder, lamp) on the first wall
   * face that opens onto known ground (south, east, north, west), drawn by the
   * theme's 2D painter into a decal, so both views show the same thing.
   */
  private decorate(scene: Scene, c: SceneCell, seeThrough: boolean): void {
    const kind = this.painter.decorationOf(c, scene);
    if (!kind || seeThrough) {
      return;
    }
    const faces: [number, number, number][] = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
    const face = faces.find(([dx, dy]) => {
      const n = cellAt(scene, c.x + dx, c.y + dy);
      return n !== null && n.type !== 'WALL';
    });
    if (!face) {
      return;
    }
    const [dx, dy, yaw] = face;
    const pos = new Vector3(c.x + 0.5 + dx * 0.503, WALL_H * 0.5, c.y + 0.5 + dy * 0.503);
    const decal = new Mesh(this.geo.decal, this.decalMaterial(kind));
    decal.position.copy(pos);
    decal.rotation.y = yaw;
    decal.receiveShadow = true;
    this.props.add(decal);
    if (kind === 'lamp' || kind === 'brazier') {
      const flame = new Sprite(this.flame);
      const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.08);
      flame.position.copy(pos).add(out).add(new Vector3(0, WALL_H * 0.12, 0));
      flame.scale.set(0.5, 0.5, 1);
      this.props.add(flame);
      const light = flame.position.clone().add(out.multiplyScalar(3));
      this.lamps.push({ flame, position: light, phase: cellNoise(c.x, c.y, 60) * 1000, base: 0.5 });
    }
  }

  /** The decal material for a decoration, made the first time it is needed. */
  private decalMaterial(kind: WallDecoration): Material {
    let m = this.decals.get(kind);
    if (!m) {
      m = new MeshStandardMaterial({
        map: decalTexture(this.painter, kind), transparent: true, alphaTest: 0.05, roughness: 0.9,
        polygonOffset: true, polygonOffsetFactor: -2,
      });
      this.decals.set(kind, m);
    }
    return m;
  }

  /** One enemy model per visible enemy; they jump between cells (no ids yet). */
  private placeEnemies(scene: Scene): void {
    if (!this.enemyTemplate) {
      return;
    }
    while (this.enemies.length < scene.enemies.length) {
      const e = this.enemyTemplate.clone(true);
      this.enemies.push(e);
      this.world.add(e);
    }
    this.enemies.forEach((obj, i) => {
      const pos = scene.enemies[i];
      obj.visible = !!pos;
      if (pos) {
        obj.position.set(pos.x + 0.5, 0, pos.y + 0.5);
        obj.rotation.y = YAW[this.enemyFacing[i] ?? 'DOWN'];
      }
    });
  }

  private placeGems(scene: Scene): void {
    this.gems.forEach((g) => this.world.remove(g));
    this.gems = scene.gems.map((g) => {
      const gem = this.kit.gem();
      gem.position.set(g.x + 0.5, 0.32, g.y + 0.5);
      this.world.add(gem);
      return gem;
    });
  }

  /** A small brass lantern with glowing amber glass, held in the hero's hand. */
  private lanternMesh(): Group {
    const p = this.theme.palette;
    const g = new Group();
    const glass = new Mesh(new CylinderGeometry(0.05, 0.05, 0.1, 10),
      new MeshStandardMaterial({ color: p.lantern, emissive: p.lantern, emissiveIntensity: 2.5 }));
    const brass = new MeshStandardMaterial({ color: '#7a5226', metalness: 0.7, roughness: 0.4 });
    const cap = new Mesh(new CylinderGeometry(0.03, 0.06, 0.04, 10), brass);
    cap.position.y = 0.07;
    const base = new Mesh(new CylinderGeometry(0.06, 0.06, 0.025, 10), brass);
    base.position.y = -0.06;
    g.add(glass, cap, base);
    g.position.set(-0.26, 0.42, 0.16); // the model faces +z, so its right hand is on -x
    return g;
  }

  /** Dust motes drifting up through the lantern light. Positions come from a hash, not Math.random(). */
  private createDust(): Points {
    const n = 90;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = cellNoise(i, 0, 1) * Math.PI * 2;
      const r = Math.sqrt(cellNoise(i, 0, 2)) * 2.2;
      pos.set([Math.cos(a) * r, cellNoise(i, 1, 2) * 1.6, Math.sin(a) * r], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    return new Points(geometry, new PointsMaterial({
      color: this.theme.palette.lantern, size: 0.025, transparent: true, opacity: 0.55,
      blending: AdditiveBlending, depthWrite: false,
    }));
  }

  /** Empties a group. Geometry and materials belong to the kit and are kept; instance buffers are freed. */
  private clear(group: Group): void {
    for (const child of [...group.children]) {
      group.remove(child);
      if (child instanceof InstancedMesh) {
        child.dispose();
      }
    }
  }
}

/**
 * Prepares a GLB model: scaled to a height in cells, feet on the floor, centred
 * on its cell, turned to face +z, casting shadows (see-through ones do not).
 *
 * @param art the character's opacity (below 1: see-through) and glow colour (lit from within), if any
 */
function standUp(model: Object3D, height: number, yaw: number, art: { opacity?: number; glow?: string } = {}): Group {
  const opacity = art.opacity ?? 1;
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  model.scale.setScalar(height / Math.max(size.y, 1e-6));
  const scaled = new Box3().setFromObject(model);
  const centre = scaled.getCenter(new Vector3());
  model.position.set(-centre.x, -scaled.min.y, -centre.z);
  model.traverse((o) => {
    if (o instanceof Mesh) {
      // These GLBs ship positions only; without normals the lighting is wrong.
      if (!o.geometry.getAttribute('normal')) {
        o.geometry.computeVertexNormals();
      }
      o.castShadow = opacity >= 1;
      o.receiveShadow = true;
      if (opacity < 1 || art.glow) { // the ghost: its own materials, faded and faintly lit from within
        const fade = (m: Material) => {
          const faded = m.clone();
          faded.transparent = opacity < 1;
          faded.opacity = opacity;
          faded.depthWrite = opacity >= 1;
          if (art.glow && faded instanceof MeshStandardMaterial) {
            faded.emissive = new Color(art.glow);
            faded.emissiveIntensity = 0.35;
          }
          return faded;
        };
        o.material = Array.isArray(o.material) ? o.material.map(fade) : fade(o.material);
      }
    }
  });
  const wrapper = new Group();
  const turn = new Group();
  turn.rotation.y = yaw;
  turn.add(model);
  wrapper.add(turn);
  return wrapper;
}

function disposeMaterial(m: Material): void {
  for (const value of Object.values(m)) {
    if (value instanceof Texture) value.dispose();
  }
  m.dispose();
}

/** The signed angle to turn from one yaw to another, the short way round (radians). */
function shortestTurn(from: number, to: number): number {
  const d = to - from;
  return Math.atan2(Math.sin(d), Math.cos(d));
}
