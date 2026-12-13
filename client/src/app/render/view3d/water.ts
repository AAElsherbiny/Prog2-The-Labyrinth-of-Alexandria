import {
  AdditiveBlending, DoubleSide, FogExp2, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Scene as World, Sprite,
  SpriteMaterial, Texture, Vector3,
} from 'three';
import { Atmosphere } from '../../theme/theme';
import { cellNoise } from '../scene';

/** How thick the water is: higher hides far cells sooner. */
const FOG_DENSITY = 0.24;
const BEAMS = 5;
const BUBBLES = 10;
const BURST_MS = 1400;
const RISE_MS = 2200;

/**
 * The 3D view's water (TH22), for a theme with an atmosphere: blue fog and
 * background, shafts of sunlight slanting down round the diver and swaying,
 * and bubbles rising from his helmet in small bursts. Everything follows the
 * clock and hashes: no Math.random().
 */
export class Water {
  private readonly beams = new Group();
  private readonly bubbles: Sprite[] = [];
  private readonly beamGeometry = new PlaneGeometry(0.5, 4.5).translate(0, 2.25, 0);
  private readonly beamMaterial: MeshBasicMaterial;
  private readonly bubbleMaterial: SpriteMaterial;

  /**
   * Adds the water to a world.
   *
   * @param world the Three.js scene
   * @param atmosphere the theme's water colours
   * @param light colour of the sunlight and bubbles
   * @param glow the soft round texture shared by the renderer
   */
  constructor(private readonly world: World, atmosphere: Atmosphere, light: string, glow: Texture) {
    world.fog = new FogExp2(atmosphere.water, FOG_DENSITY);
    this.beamMaterial = new MeshBasicMaterial({
      color: light, transparent: true, opacity: 0.045, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
      fog: false,
    });
    this.bubbleMaterial = new SpriteMaterial({ map: glow, color: light, transparent: true, depthWrite: false, opacity: 0.7 });
    for (let i = 0; i < BEAMS; i++) {
      const beam = new Mesh(this.beamGeometry, this.beamMaterial);
      this.beams.add(beam);
    }
    for (let i = 0; i < BUBBLES; i++) {
      const b = new Sprite(this.bubbleMaterial);
      b.visible = false;
      this.bubbles.push(b);
      world.add(b);
    }
    world.add(this.beams);
  }

  /**
   * Moves the light shafts and bubbles for this frame.
   *
   * @param time ms since the renderer started
   * @param motion false with reduced motion: the shafts stay still and no bubbles rise
   * @param hero the hero's position on the floor, in world units
   * @param head height of the helmet above the floor
   */
  update(time: number, motion: boolean, hero: Vector3, head: number): void {
    this.beams.position.copy(hero);
    this.beams.children.forEach((beam, i) => {
      const a = (i / BEAMS) * Math.PI * 2 + cellNoise(i, 0, 160) * 0.8;
      const r = 0.8 + cellNoise(i, 1, 160) * 1.6;
      beam.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      beam.rotation.set(0, a, 0.25 + (motion ? Math.sin(time / 2600 + i * 1.3) * 0.06 : 0));
    });
    // A burst every BURST_MS; each bubble remembers where the helmet was when it left.
    const burst = Math.floor(time / BURST_MS);
    this.bubbles.forEach((b, i) => {
      const round = burst - (i >= BUBBLES / 2 ? 1 : 0);
      const j = i % (BUBBLES / 2);
      const age = time - (round * BURST_MS + j * 120);
      b.visible = motion && age > 0 && age < RISE_MS;
      if (!b.visible) {
        return;
      }
      const rise = age / RISE_MS;
      b.position.set(hero.x + 0.05 + Math.sin(age / 180 + j) * 0.04, head + rise * 2.2, hero.z + Math.cos(age / 210 + j) * 0.04);
      const s = (0.05 + j * 0.012) * (1 - rise * 0.6); // the material is shared, so they fade by shrinking
      b.scale.set(s, s, 1);
    });
  }

  /** Takes the water out of the world and frees what it made. */
  dispose(): void {
    this.world.fog = null;
    this.world.remove(this.beams);
    this.bubbles.forEach((b) => this.world.remove(b));
    this.beamGeometry.dispose();
    this.beamMaterial.dispose();
    this.bubbleMaterial.dispose();
  }
}
