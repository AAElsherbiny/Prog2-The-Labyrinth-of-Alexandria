import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, Box3, BoxGeometry, BufferAttribute, BufferGeometry,
  CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, HemisphereLight, InstancedMesh, Material, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight, Points, PointsMaterial, SRGBColorSpace, Scene as World, Sprite, SpriteMaterial, Texture,
  TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Direction, PositionDto } from '../../models';
import { ThemeDefinition } from '../../theme/theme';
import { BoardRenderer, RendererOptions } from '../board-renderer';
import { painterFor } from '../canvas2d/painter-registry';
import { TilePainter, WallDecoration } from '../canvas2d/tile-painter';
import { facingOf } from '../enemy-facing';
import { HeroMotion, HeroPose } from '../hero-motion';
import { Scene, SceneCell, cellAt, cellNoise, isWall } from '../scene';
import { decalTexture, floorTexture, glowTexture, wallSideTexture, wallTopTexture } from './textures';

/** Wall height in cells. Low enough that the fixed camera sees over the walls. */
const WALL_H = 1.0;
/** Chase camera: how far behind the hero, how high, and how far ahead it looks (cells). */
const CAMERA_BACK = 2.3;
const CAMERA_HEIGHT = 2.7;
const LOOK_AHEAD = 1.6;
const FIELD_OF_VIEW = 55;
const STEP_MS = 220;
/** Lantern brightness (Three.js units: candela). */
const LANTERN_POWER = 4.5;
/** Oil lamps nearest the hero that get a real light (the rest only glow). */
const LAMP_LIGHTS = 4;
/** Brightness of explored-but-not-lit cells, relative to lit ones. */
const EXPLORED_TINT = 0.5;

const YAW: Record<Direction, number> = { DOWN: 0, RIGHT: Math.PI / 2, UP: Math.PI, LEFT: -Math.PI / 2 };

/**
 * The 3D view, a third-person camera behind the hero (TH4, TH17), built with
 * Three.js from simple modular pieces: one box per wall, one tile per floor
 * cell, small props for wells, loopholes, the entrance and the exit, and the
 * theme's GLB characters.
 *
 * The camera looks along the heading (set by {@link setHeading}) and swings
 * round smoothly when it changes. The hero faces the heading too.
 *
 * Fog: hidden cells are not built at all, explored cells are built darker, and
 * the hero's lantern is a real point light whose reach comes from the cells
 * the server marked VISIBLE (Scene.lanternRadius). Walls just behind the hero,
 * between him and the camera, turn see-through so he is never hidden.
 */
export class ThirdPersonRenderer implements BoardRenderer {
  private readonly painter: TilePainter;
  private readonly motion: HeroMotion;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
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
  private enemyTemplate: Object3D | null = null;
  private enemies: Object3D[] = [];
  private gems: Group[] = [];
  private lamps: { flame: Sprite; position: Vector3; phase: number }[] = [];
  private pulses: { material: MeshBasicMaterial; base: number; phase: number }[] = [];

  private scene: Scene | null = null;
  private previousEnemies: PositionDto[] = [];
  private enemyFacing: Direction[] = [];
  private heroYaw = 0;
  private heading: Direction = 'DOWN';
  /** The camera's current yaw; it eases towards YAW[heading]. */
  private cameraYaw = 0;

  private readonly mats: ReturnType<ThirdPersonRenderer['createMaterials']>;
  private readonly geo = {
    wall: new BoxGeometry(1, WALL_H, 1),
    floor: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    disc: new CircleGeometry(0.29, 24).rotateX(-Math.PI / 2),
    rim: new TorusGeometry(0.35, 0.08, 6, 18).rotateX(-Math.PI / 2),
    glowFloor: new PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2),
    decal: new PlaneGeometry(0.86, 0.86 * WALL_H),
    gem: new CylinderGeometry(0.1, 0.13, 0.24, 8),
    jamb: new BoxGeometry(0.2, 1.25, 0.34),
    lintel: new BoxGeometry(1.06, 0.2, 0.38),
    opening: new PlaneGeometry(0.66, 1.05),
    rope: new CylinderGeometry(0.025, 0.025, 1.4, 6),
    coil: new TorusGeometry(0.14, 0.03, 6, 16).rotateX(-Math.PI / 2),
  };

  /**
   * @param theme the theme to draw
   * @param options shared renderer options
   */
  constructor(private readonly theme: ThemeDefinition, private readonly options: RendererOptions) {
    this.painter = painterFor(theme);
    this.motion = new HeroMotion(options.reducedMotion ? 0 : STEP_MS);
    this.mats = this.createMaterials();
    const p = theme.palette;

    this.world.background = new Color(p.background);
    this.world.add(new AmbientLight(p.lanternGlow, 0.18));
    this.world.add(new HemisphereLight(p.wallLight, p.pit, 0.25));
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
    this.heroBody.add(standUp(hero.scene, this.theme.hero.height, this.theme.hero.modelYaw));
    this.enemyTemplate = standUp(enemy.scene, this.theme.enemy.height, this.theme.enemy.modelYaw);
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
    Object.values(this.mats).flat().forEach((m) => disposeMaterial(m));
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
    this.camera.position.copy(this.target).addScaledVector(ahead, -CAMERA_BACK).setY(CAMERA_HEIGHT);
    this.camera.lookAt(this.target.clone().addScaledVector(ahead, LOOK_AHEAD).setY(0.3));

    const flicker = moving ? 1 + 0.06 * Math.sin(time / 70) * Math.sin(time / 23) : 1;
    this.lanternLight.intensity = LANTERN_POWER * flicker;
    this.lamps.forEach((l, i) => {
      const f = moving ? 0.85 + 0.15 * Math.sin((time + l.phase) / 90) * Math.sin((time + l.phase) / 37) : 1;
      l.flame.scale.set(0.5 * f, 0.5 * f, 1);
      const light = this.lampLights[i];
      if (light) {
        light.intensity = 2.2 * f;
      }
    });
    this.pulses.forEach((p) => {
      p.material.opacity = p.base * (moving ? 0.65 + 0.35 * Math.sin(time / 420 + p.phase) : 0.85);
    });
    this.gems.forEach((g, i) => {
      g.rotation.y = moving ? time / 900 + i : 0;
      g.position.y = moving ? 0.32 + Math.sin(time / 380 + i) * 0.04 : 0.32;
    });
    this.enemies.forEach((e, i) => {
      e.rotation.z = moving ? Math.sin(time / 300 + i * 1.7) * 0.03 : 0;
    });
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
    this.heroBody.position.y = pose.moving && moving ? Math.abs(Math.sin(pose.progress * Math.PI * 2)) * 0.05 : 0;
    this.heroBody.rotation.x = pose.moving && moving ? 0.06 : 0;
  }

  /** Rebuilds the visible maze. Runs once per turn, so it can be simple. */
  private buildTerrain(scene: Scene): void {
    this.clear(this.terrain);
    this.clear(this.props);
    this.lamps = [];
    this.pulses = [];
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
    this.terrain.add(this.instanced(this.geo.floor, this.mats.floor, ground, 0, true));
    this.terrain.add(this.instanced(this.geo.wall, this.mats.wall, walls.filter((c) => !inFront(c)), WALL_H / 2, true));
    this.terrain.add(this.instanced(this.geo.wall, this.mats.wallSeeThrough, walls.filter(inFront), WALL_H / 2, false));

    for (const c of walls) {
      this.decorate(scene, c, inFront(c));
    }
    let exits = 0;
    for (const c of ground) {
      if (c.type === 'WELL') this.well(c);
      if (c.type === 'LOOPHOLE') this.loophole(c);
      if (c.type === 'ENTRANCE') this.entrance(c);
      if (c.type === 'EXIT') this.exit(scene, c, exits++);
    }
    this.exitLights.forEach((l, i) => { if (i >= exits) l.intensity = 0; });

    // Real light only for the lamps nearest the hero; the others just glow.
    const byDistance = [...this.lamps].sort((a, b) =>
      a.position.distanceToSquared(this.heroRig.position) - b.position.distanceToSquared(this.heroRig.position));
    this.lamps = byDistance;
    this.lampLights.forEach((light, i) => {
      const lamp = byDistance[i];
      light.visible = !!lamp;
      if (lamp) light.position.copy(lamp.position);
    });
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
   * A carving, niche or lamp on the first wall face that opens onto known ground
   * (south, east, north, west). The camera turns, so any face can be seen.
   */
  private decorate(scene: Scene, c: SceneCell, seeThrough: boolean): void {
    const kind = this.painter.decorationOf(c);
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
    const decal = new Mesh(this.geo.decal, this.mats.decals[kind]);
    decal.position.copy(pos);
    decal.rotation.y = yaw;
    decal.receiveShadow = true;
    this.props.add(decal);
    if (kind === 'lamp') {
      const flame = new Sprite(this.mats.flame);
      const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.08);
      flame.position.copy(pos).add(out).add(new Vector3(0, WALL_H * 0.12, 0));
      flame.scale.set(0.5, 0.5, 1);
      this.props.add(flame);
      const light = flame.position.clone().add(out.multiplyScalar(3));
      this.lamps.push({ flame, position: light, phase: cellNoise(c.x, c.y, 60) * 1000 });
    }
  }

  private well(c: SceneCell): void {
    const rim = new Mesh(this.geo.rim, this.mats.rim);
    rim.position.set(c.x + 0.5, 0.05, c.y + 0.5);
    rim.castShadow = true;
    rim.receiveShadow = true;
    const pit = new Mesh(this.geo.disc, this.mats.pit);
    pit.position.set(c.x + 0.5, 0.012, c.y + 0.5);
    this.props.add(rim, pit);
  }

  private loophole(c: SceneCell): void {
    const hole = new Mesh(this.geo.disc, this.mats.crack);
    hole.position.set(c.x + 0.5, 0.012, c.y + 0.5);
    hole.scale.set(1.25, 1, 1);
    hole.rotation.y = cellNoise(c.x, c.y, 5) * Math.PI;
    const glowMat = this.mats.loopholeGlow.clone();
    const glowMesh = new Mesh(this.geo.glowFloor, glowMat);
    glowMesh.position.set(c.x + 0.5, 0.02, c.y + 0.5);
    this.pulses.push({ material: glowMat, base: c.lit ? 0.9 : 0.45, phase: cellNoise(c.x, c.y, 6) * 6 });
    this.props.add(hole, glowMesh);
  }

  /** The rope the explorer came down, and a pool of daylight from the hole above. */
  private entrance(c: SceneCell): void {
    const rope = new Mesh(this.geo.rope, this.mats.rope);
    rope.position.set(c.x + 0.62, 0.7, c.y + 0.5); // up to just above the walls, then out of sight
    rope.castShadow = true;
    const coil = new Mesh(this.geo.coil, this.mats.rope);
    coil.position.set(c.x + 0.62, 0.03, c.y + 0.58);
    const pool = new Mesh(this.geo.glowFloor, this.mats.daylight);
    pool.position.set(c.x + 0.5, 0.015, c.y + 0.5);
    this.props.add(rope, coil, pool);
  }

  /** A stone doorway with daylight in it, turned to span the corridor. */
  private exit(scene: Scene, c: SceneCell, index: number): void {
    const door = new Group();
    const left = new Mesh(this.geo.jamb, this.mats.wall[0]);
    left.position.set(-0.42, 0.625, 0);
    const right = left.clone();
    right.position.x = 0.42;
    const lintel = new Mesh(this.geo.lintel, this.mats.wall[2]);
    lintel.position.set(0, 1.25, 0);
    const opening = new Mesh(this.geo.opening, this.mats.opening);
    opening.position.set(0, 0.53, -0.02);
    [left, right, lintel].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    door.add(left, right, lintel, opening);
    // Span the open direction: if walls are east/west, the doorway runs east-west.
    const eastWest = isWall(scene, c.x - 1, c.y) || isWall(scene, c.x + 1, c.y);
    door.rotation.y = eastWest ? 0 : Math.PI / 2;
    door.position.set(c.x + 0.5, 0, c.y + 0.5);
    const pool = new Mesh(this.geo.glowFloor, this.mats.daylight);
    pool.position.set(c.x + 0.5, 0.015, c.y + 0.5);
    this.props.add(door, pool);
    const light = this.exitLights[index];
    if (light) {
      light.position.set(c.x + 0.5, 0.9, c.y + 0.5);
      light.intensity = c.lit ? 3 : 1.2;
    }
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
      const group = new Group();
      const stone = new Mesh(this.geo.gem, this.mats.gem);
      stone.castShadow = true;
      const halo = new Sprite(this.mats.gemGlow);
      halo.scale.set(0.9, 0.9, 1);
      group.add(stone, halo);
      group.position.set(g.x + 0.5, 0.32, g.y + 0.5);
      this.world.add(group);
      return group;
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

  private createMaterials() {
    const p = this.theme.palette;
    const glowTex = glowTexture();
    const side = new MeshStandardMaterial({ map: wallSideTexture(p), roughness: 0.95 });
    const top = new MeshStandardMaterial({ map: wallTopTexture(p), roughness: 0.9 });
    const seeSide = side.clone();
    const seeTop = top.clone();
    for (const m of [seeSide, seeTop]) {
      m.transparent = true;
      m.opacity = 0.28;
      m.depthWrite = false;
    }
    const additive = (color: string, opacity: number, map: Texture = glowTex) => new MeshBasicMaterial({
      color, map, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
    });
    const decal = (kind: WallDecoration) => new MeshStandardMaterial({
      map: decalTexture(this.painter, kind), transparent: true, alphaTest: 0.05, roughness: 0.9,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    return {
      floor: new MeshStandardMaterial({ map: floorTexture(p), roughness: 0.95 }),
      // BoxGeometry face order: +x, -x, +y (top), -y, +z, -z
      wall: [side, side, top, top, side, side] as Material[],
      wallSeeThrough: [seeSide, seeSide, seeTop, seeTop, seeSide, seeSide] as Material[],
      decals: { lamp: decal('lamp'), relief: decal('relief'), ankh: decal('ankh'), niche: decal('niche') },
      rim: new MeshStandardMaterial({ color: p.wellRim, roughness: 0.9 }),
      pit: new MeshBasicMaterial({ color: p.pit }),
      crack: new MeshBasicMaterial({ color: p.loophole }),
      loopholeGlow: additive(p.loopholeGlow, 0.9),
      rope: new MeshStandardMaterial({ color: p.entrance, roughness: 1 }),
      daylight: additive(p.exitLight, 0.35),
      opening: new MeshBasicMaterial({ color: p.exitLight }),
      gem: new MeshStandardMaterial({
        color: p.gem, emissive: p.gem, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.1, flatShading: true,
      }),
      gemGlow: new SpriteMaterial({ map: glowTex, color: p.gem, blending: AdditiveBlending, depthWrite: false, opacity: 0.8 }),
      flame: new SpriteMaterial({ map: glowTex, color: p.lampFlame, blending: AdditiveBlending, depthWrite: false }),
    };
  }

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
 * on its cell, turned to face +z, casting shadows.
 */
function standUp(model: Object3D, height: number, yaw: number): Group {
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
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const wrapper = new Group();
  const turn = new Group();
  turn.rotation.y = yaw;
  turn.add(model);
  wrapper.add(turn);
  return wrapper;
}

function disposeMaterial(m: Material | Record<string, Material>): void {
  if (m instanceof Material) {
    for (const value of Object.values(m)) {
      if (value instanceof Texture) value.dispose();
    }
    m.dispose();
  } else {
    Object.values(m).forEach(disposeMaterial);
  }
}

/** The signed angle to turn from one yaw to another, the short way round (radians). */
function shortestTurn(from: number, to: number): number {
  const d = to - from;
  return Math.atan2(Math.sin(d), Math.cos(d));
}
