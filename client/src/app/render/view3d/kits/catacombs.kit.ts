import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group,
  IcosahedronGeometry, LatheGeometry, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  RepeatWrapping, SRGBColorSpace, SphereGeometry, Sprite, SpriteMaterial, Texture, TorusGeometry, Vector2,
} from 'three';
import { ThemePalette } from '../../../theme/theme';
import { alpha, mix } from '../../color';
import { drawApisRelief, drawNicheMural, drawOfferingRelief, drawProcession } from '../../canvas2d/catacombs-art';
import { sliceOf } from '../../canvas2d/catacombs.painter';
import { WallStyle } from '../../canvas2d/tile-painter';
import { Scene, SceneCell, cellNoise } from '../../scene';
import { Piece, ThemeKit3D, WALL_H } from '../kit';
import { Secret } from '../../secret';
import { SecretParts } from '../secret-parts';
import { KitParts } from '../kit-parts';
import { floorTexture, pictureWallTexture, wallSideTexture, wallTopTexture } from '../textures';

/** Height of the tallest furniture as modelled (the column's abacus); scaled down to WALL_H. */
const FURNITURE_TOP = 1.42;
/** Thickness of the thin walls at the sides of a statue's alcove (TH18). */
const ALCOVE_SIDE = 0.08;
/** How much broader than tall-to-scale statues and columns are drawn, so they fill their alcove. */
const ALCOVE_FILL = 1.25;

/**
 * The Forgotten Catacombs in 3D, after Kom El-Shoqafa (TH18): sandstone walls,
 * some carved in relief (the Apis bull; offerings to Osiris) or painted as a
 * burial niche; statues of a pharaoh or of Anubis, and papyrus columns,
 * standing in wall cells; stone-rimmed wells, a rope and daylight at the
 * entrance, a stone doorway at the exit, and an emerald.
 */
export class CatacombsKit implements ThemeKit3D {
  private readonly parts: KitParts;
  /** Story mode's secret in this theme (EG1 to EG3). */
  private readonly secretParts: SecretParts;
  readonly floor: Material;
  private readonly walls = new Map<WallStyle, Material[]>();
  private readonly seeThrough = new Map<WallStyle, Material[]>();
  private readonly mats: { rim: Material; pit: Material; rope: Material; gem: Material; gemGlow: SpriteMaterial };
  /** Carved sandstone for statues and columns, and its see-through copy (TH18). */
  private readonly carved: Carved;
  private readonly ghost: Carved;
  private readonly geo = {
    rim: new TorusGeometry(0.35, 0.08, 6, 18).rotateX(-Math.PI / 2),
    rope: new CylinderGeometry(0.025, 0.025, 1.4, 6),
    coil: new TorusGeometry(0.14, 0.03, 6, 16).rotateX(-Math.PI / 2),
    gem: ovalCut(),
    // statue
    plinth: new BoxGeometry(0.56, 0.16, 0.48),
    backPillar: new BoxGeometry(0.22, 1.02, 0.07),
    leg: new BoxGeometry(0.09, 0.42, 0.12),
    kilt: new CylinderGeometry(0.13, 0.19, 0.24, 4).rotateY(Math.PI / 4),
    belt: new BoxGeometry(0.29, 0.035, 0.21),
    torso: new CylinderGeometry(0.2, 0.14, 0.34, 4).rotateY(Math.PI / 4),
    // a broad collar: half a thin disc hanging below the neck, facing +z
    collar: new CylinderGeometry(0.15, 0.15, 0.025, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2),
    arm: new BoxGeometry(0.065, 0.34, 0.09),
    stump: new BoxGeometry(0.068, 0.14, 0.092),
    fist: new SphereGeometry(0.045, 6, 4),
    head: new SphereGeometry(0.09, 12, 10),
    nemes: new CylinderGeometry(0.09, 0.16, 0.2, 4).rotateY(Math.PI / 4),
    lappet: new BoxGeometry(0.05, 0.17, 0.03),
    uraeus: new ConeGeometry(0.018, 0.06, 4),
    beard: new BoxGeometry(0.03, 0.075, 0.03),
    jackal: new BoxGeometry(0.12, 0.12, 0.14),
    snout: new CylinderGeometry(0.022, 0.045, 0.17, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2),
    ear: new ConeGeometry(0.035, 0.16, 4),
    staff: new CylinderGeometry(0.012, 0.012, 1.05, 5),
    staffHead: new BoxGeometry(0.07, 0.03, 0.03),
    chunk: new IcosahedronGeometry(0.05, 0),
    // papyrus column
    base: new CylinderGeometry(0.24, 0.26, 0.1, 20),
    shaft: new CylinderGeometry(0.15, 0.17, 1.0, 20),
    tie: new TorusGeometry(0.152, 0.014, 4, 20).rotateX(Math.PI / 2),
    capital: new CylinderGeometry(0.3, 0.15, 0.25, 20),
    abacus: new BoxGeometry(0.5, 0.08, 0.5),
  };

  constructor(palette: ThemePalette) {
    const p = palette;
    const k = this.parts = new KitParts(p);
    this.secretParts = new SecretParts(k, p);
    shadeFacets(this.geo.gem, p);
    Object.values(this.geo).forEach((g) => k.keep(g));
    const standard = (opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
      k.keep(new MeshStandardMaterial({ roughness: 0.9, ...opts }));
    this.floor = standard({ map: k.keep(floorTexture(p)), roughness: 0.95 });
    const top = standard({ map: k.keep(wallTopTexture(p)) });
    const side = (map: Texture) => standard({ map: k.keep(map), roughness: 0.95 });
    const block = (s: Material) => [s, s, top, top, s, s];
    const styles: [WallStyle, Material[]][] = [
      ['stone', block(side(wallSideTexture(p)))],
      ['apis', block(side(pictureWallTexture(p, (ctx, x, y, w, h) => drawApisRelief(ctx, p, x, y, w, h, 3))))],
      ['offering', block(side(pictureWallTexture(p, (ctx, x, y, w, h) => drawOfferingRelief(ctx, p, x, y, w, h, 4))))],
      ['mural', block(side(pictureWallTexture(p, (ctx, x, y, w, h) => drawNicheMural(ctx, p, x, y, w, h))))],
    ];
    // Long carved processions over 2 or 3 walls: each wall shows its own slice on
    // the face towards +z, and the mirror slice towards -z, so the scene reads
    // left to right from either side. The ends of the block are plain stone.
    const plain = styles[0][1][0];
    for (const style of ['frieze2a', 'frieze2b', 'frieze3a', 'frieze3b', 'frieze3c'] as WallStyle[]) {
      const { length, part } = sliceOf(style)!;
      const slice = (k: number) => side(pictureWallTexture(p, (ctx, x, y, w, h) =>
        drawProcession(ctx, p, x, y, w, h, { length, part: k })));
      styles.push([style, [plain, plain, top, top, slice(part), slice(length - 1 - part)]]);
    }
    for (const [style, mats] of styles) {
      this.walls.set(style, mats);
      this.seeThrough.set(style, k.seeThrough(mats));
    }
    const sandstone = mix(p.wallTop, p.wallLight, 0.25);
    this.mats = {
      rim: standard({ color: p.wellRim }),
      pit: k.keep(new MeshBasicMaterial({ color: p.pit })),
      rope: standard({ color: p.entrance, roughness: 1 }),
      // A cut stone, not glass: each facet has its own shade of green (vertex
      // colours), lit flat, with a little glow so it shows in the dark.
      gem: standard({
        vertexColors: true, roughness: 0.12, metalness: 0.2, flatShading: true,
        emissive: p.gemDark, emissiveIntensity: 0.6,
      }),
      gemGlow: k.sprite(p.gem, 0.4),
    };
    const carve = (kind: Weathering) => standard({ map: k.keep(weatheredTexture(p, sandstone, kind)), roughness: 0.88 });
    this.carved = {
      stone: carve('cracked'),
      pleats: carve('pleats'),
      plinth: carve('glyphs'),
      shaft: standard({ map: k.keep(bandTexture(p, sandstone, 'rings')) }),
      capital: standard({ map: k.keep(bandTexture(p, sandstone, 'ribs')) }),
    };
    const keys = Object.keys(this.carved) as (keyof Carved)[];
    const see = k.seeThrough(keys.map((key) => this.carved[key]));
    this.ghost = Object.fromEntries(keys.map((key, i) => [key, see[i]])) as unknown as Carved;
  }

  wallMaterials(style: WallStyle, seeThrough: boolean): Material[] {
    const map = seeThrough ? this.seeThrough : this.walls;
    return map.get(style) ?? map.get('stone')!;
  }

  /**
   * A statue or a column standing in an alcove (TH18): a sandstone wall fills
   * the back of the cell and thin walls close its sides, so the cell hides
   * what is behind it and two alcoves side by side have a wall between them.
   * Both are scaled so their tops line up with the wall tops. Between the hero
   * and the camera they turn see-through, as walls do.
   */
  furniture(style: WallStyle, cell: SceneCell, scene: Scene, seeThrough: boolean): Piece {
    const m = seeThrough ? this.ghost : this.carved;
    const piece = style === 'pillar' ? this.pillar(m, cell)
      : this.statue(cellNoise(cell.x, cell.y, 9) < 0.5 ? 'pharaoh' : 'anubis', m, cell);
    const s = WALL_H / FURNITURE_TOP;
    piece.scale.set(s * ALCOVE_FILL, s, s * ALCOVE_FILL); // a little broader, to fill the alcove
    const stone = this.wallMaterials('stone', seeThrough);
    const alcove = this.parts.backed(piece, cell, scene, stone, 0.3, 0.1, ALCOVE_SIDE);
    const secret = scene.secret;
    if (secret?.kind === 'plinth' && secret.x === cell.x && secret.y === cell.y) {
      alcove.rotation.y = 0; // the statue with the names faces south, where its cartouche is seen in 2D too (EG2)
    }
    return { object: alcove };
  }

  well(): Piece {
    const g = new Group();
    const rim = this.parts.solid(this.geo.rim, this.mats.rim);
    rim.position.y = 0.05;
    const pit = new Mesh(this.parts.geo.disc, this.mats.pit);
    pit.position.y = 0.012;
    g.add(rim, pit);
    return { object: g };
  }

  loophole(cell: SceneCell): Piece {
    return this.parts.vortexPiece(cell);
  }

  /** The rope the explorer came down, and a pool of daylight from the hole above. */
  entrance(): Piece {
    const g = new Group();
    const rope = this.parts.solid(this.geo.rope, this.mats.rope);
    rope.position.set(0.12, 0.7, 0); // up to just above the walls, then out of sight
    const coil = new Mesh(this.geo.coil, this.mats.rope);
    coil.position.set(0.12, 0.03, 0.08);
    g.add(rope, coil, this.parts.daylightPool());
    return { object: g };
  }

  exit(cell: SceneCell, scene: Scene): Piece {
    const stone = this.walls.get('stone')!;
    const g = new Group();
    g.add(this.parts.doorway(cell, scene, stone[0], stone[2]), this.parts.daylightPool());
    return { object: g };
  }

  floorDetail(): Piece | null {
    return null;
  }

  /** An oval-cut emerald standing on its edge, table towards +z, with a faint glow. */
  gem(): Object3D {
    const g = new Group();
    const stone = this.parts.solid(this.geo.gem, this.mats.gem);
    const halo = new Sprite(this.mats.gemGlow);
    halo.scale.set(0.6, 0.6, 1);
    g.add(stone, halo);
    return g;
  }

  secret(secret: Secret, cell: SceneCell, scene: Scene): Piece | null {
    return this.secretParts.cartouche(secret.found);
  }

  dispose(): void {
    this.parts.dispose();
  }

  /**
   * A standing statue on a carved plinth, facing +z, built from boxes, tapered
   * four-sided shapes and spheres: striding legs, a pleated kilt and belt, a
   * back pillar, a broad collar, arms with fists, and either the striped nemes
   * head-cloth (with uraeus and false beard) or the jackal head of Anubis
   * holding a was-sceptre. Old and damaged, chosen per cell by a hash so it
   * never changes: sometimes a forearm has broken off and lies on the plinth,
   * or one of Anubis's ears is gone; chips of stone lie at its feet.
   *
   * @param kind which figure
   * @param m the carved materials (solid or see-through)
   * @param cell the wall cell, for the damage hash
   * @return the statue, foot at the origin
   */
  private statue(kind: 'pharaoh' | 'anubis', m: Carved, cell: SceneCell): Group {
    const g = new Group();
    const add = (geo: keyof typeof this.geo, mat: Material, x: number, y: number, z = 0) => {
      const mesh = this.parts.solid(this.geo[geo], mat);
      mesh.position.set(x, y, z);
      g.add(mesh);
      return mesh;
    };
    add('plinth', m.plinth, 0, 0.08);
    add('backPillar', m.stone, 0, 0.67, -0.1);
    add('leg', m.stone, -0.065, 0.37);
    add('leg', m.stone, 0.065, 0.37, 0.04); // left foot forward, as Egyptian statues stride
    add('kilt', m.pleats, 0, 0.68);
    add('belt', m.stone, 0, 0.79);
    add('torso', m.stone, 0, 0.96);
    add('collar', m.pleats, 0, 1.11, 0.095);
    // Arms; on about a third of the statues one forearm has broken off.
    const broken = cellNoise(cell.x, cell.y, 13) < 0.35 ? (cellNoise(cell.x, cell.y, 14) < 0.5 ? -1 : 1) : 0;
    for (const side of [-1, 1]) {
      if (side === broken) {
        add('stump', m.stone, side * 0.2, 1.05);
        const fallen = add('arm', m.stone, side * 0.13, 0.205, 0.17); // lying on the plinth
        fallen.rotation.set(0, 0.4 * side, Math.PI / 2);
      } else {
        add('arm', m.stone, side * 0.2, 0.95);
        add('fist', m.stone, side * 0.2, 0.77, 0.01);
      }
    }
    if (kind === 'pharaoh') {
      add('nemes', m.shaft, 0, 1.18, -0.03); // ring texture = the head-cloth's stripes
      add('head', m.stone, 0, 1.2, 0.02);
      add('lappet', m.shaft, -0.095, 1.08, 0.06);
      add('lappet', m.shaft, 0.095, 1.08, 0.06);
      add('uraeus', m.stone, 0, 1.29, 0.1);
      add('beard', m.stone, 0, 1.1, 0.08);
    } else {
      add('jackal', m.stone, 0, 1.2);
      add('snout', m.stone, 0, 1.17, 0.14);
      add('lappet', m.shaft, -0.075, 1.1, 0.05); // the wig falls in front of the shoulders
      add('lappet', m.shaft, 0.075, 1.1, 0.05);
      const earGone = cellNoise(cell.x, cell.y, 15) < 0.4 ? (cellNoise(cell.x, cell.y, 16) < 0.5 ? -1 : 1) : 0;
      for (const side of [-1, 1]) {
        if (side !== earGone) add('ear', m.stone, side * 0.04, 1.33);
      }
      if (broken !== 1) { // the was-sceptre, in the right hand (gone with that hand)
        add('staff', m.stone, 0.2, 0.62, 0.07);
        add('staffHead', m.stone, 0.215, 1.15, 0.07).rotation.z = 0.5;
      }
    }
    this.rubble(g, m.stone, cell, 0.16);
    return g;
  }

  /**
   * A papyrus column: round base, banded shaft with three ties under a flared,
   * ribbed capital, and a square abacus, all weathered; on some columns the
   * abacus has slipped a little, and chips of stone lie round the base.
   *
   * @param m the carved materials (solid or see-through)
   * @param cell the wall cell, for the damage hash
   * @return the column, foot at the origin
   */
  private pillar(m: Carved, cell: SceneCell): Group {
    const g = new Group();
    const base = this.parts.solid(this.geo.base, m.stone);
    base.position.y = 0.05;
    const shaft = this.parts.solid(this.geo.shaft, m.shaft);
    shaft.position.y = 0.6;
    g.add(base, shaft);
    for (const y of [0.98, 1.02, 1.06]) {
      const tie = this.parts.solid(this.geo.tie, m.stone);
      tie.position.y = y;
      g.add(tie);
    }
    const capital = this.parts.solid(this.geo.capital, m.capital);
    capital.position.y = 1.22;
    const abacus = this.parts.solid(this.geo.abacus, m.stone);
    abacus.position.y = 1.38;
    if (cellNoise(cell.x, cell.y, 17) < 0.4) {
      abacus.rotation.set(0.04, 0.12, -0.05); // slipped over the centuries
    }
    g.add(capital, abacus);
    this.rubble(g, m.stone, cell, 0);
    return g;
  }

  /**
   * Two to four chips of stone at a figure's feet, placed by a hash of the
   * cell, in front of it and inside the alcove.
   *
   * @param y the height they lie at (the plinth top, or the floor)
   */
  private rubble(g: Group, stone: Material, cell: SceneCell, y: number): void {
    const n = 2 + Math.floor(cellNoise(cell.x, cell.y, 18) * 3);
    for (let k = 0; k < n; k++) {
      const chip = this.parts.solid(this.geo.chunk, stone);
      const size = 0.5 + cellNoise(cell.x * 7 + k, cell.y, 19) * 0.8;
      chip.scale.set(size, size * 0.6, size);
      chip.position.set((cellNoise(cell.x, cell.y * 5 + k, 20) - 0.5) * 0.9, y + 0.02 * size,
        0.3 + cellNoise(cell.x + k, cell.y, 21) * 0.18);
      chip.rotation.set(k, k * 2.1, 0);
      g.add(chip);
    }
  }
}

/** The carved stone materials of statues and columns. */
interface Carved {
  /** Weathered sandstone, cracked and chipped. */
  stone: Material;
  /** The same with fine vertical pleats (kilt, collar). */
  pleats: Material;
  /** The same with a band of hieroglyphs (plinths). */
  plinth: Material;
  /** Banded (column shaft; also the stripes of a head-cloth). */
  shaft: Material;
  /** Ribbed (the papyrus capital). */
  capital: Material;
}

/** How a weathered stone texture is carved. */
type Weathering = 'cracked' | 'pleats' | 'glyphs';

/**
 * Old sandstone for statues: uneven tone, pits, pale chips where pieces have
 * flaked off, and dark hairline cracks, plus pleats or a band of glyphs.
 * Everything placed by cellNoise, so every game shows the same stone.
 */
function weatheredTexture(p: ThemePalette, stone: string, kind: Weathering): Texture {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, S, S);
  const salt = kind === 'cracked' ? 200 : kind === 'pleats' ? 230 : 260;
  for (let k = 0; k < 14; k++) { // blotches of darker and lighter stone
    ctx.fillStyle = alpha(cellNoise(k, 2, salt) < 0.5 ? p.wallMortar : p.wallLight, 0.14);
    ctx.beginPath();
    ctx.arc(cellNoise(k, 0, salt) * S, cellNoise(k, 1, salt) * S, 8 + cellNoise(k, 3, salt) * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = alpha(p.wallMortar, 0.5);
  if (kind === 'pleats') {
    ctx.lineWidth = 1.5;
    for (let x = 4; x < S; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, S);
      ctx.stroke();
    }
  } else if (kind === 'glyphs') {
    ctx.lineWidth = 2;
    for (const y of [S * 0.3, S * 0.7]) { // ruled band
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    ctx.fillStyle = alpha(p.wallMortar, 0.55);
    for (let k = 0; k < 8; k++) { // little signs in the band
      const x = 8 + k * 16;
      const y = S / 2;
      switch (Math.floor(cellNoise(k, 0, 270) * 4)) {
        case 0: ctx.beginPath(); ctx.ellipse(x, y, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); break;
        case 1: ctx.fillRect(x - 5, y - 1, 10, 3); break;
        case 2: ctx.beginPath(); ctx.arc(x, y - 4, 3, 0, Math.PI * 2); ctx.moveTo(x, y - 1); ctx.lineTo(x, y + 7);
          ctx.moveTo(x - 4, y + 1); ctx.lineTo(x + 4, y + 1); ctx.stroke(); break;
        default: ctx.beginPath(); ctx.moveTo(x - 5, y + 6); ctx.lineTo(x, y - 6); ctx.lineTo(x + 5, y + 6); ctx.stroke();
      }
    }
  }
  ctx.fillStyle = alpha(p.wallLight, 0.55);
  for (let k = 0; k < 6; k++) { // flaked chips, paler than the worn surface
    const x = cellNoise(k, 4, salt) * S;
    const y = cellNoise(k, 5, salt) * S;
    const r = 3 + cellNoise(k, 6, salt) * 6;
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      const rr = r * (0.6 + cellNoise(k, a, salt + 1) * 0.6);
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.fill();
  }
  ctx.strokeStyle = p.wallMortar;
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) { // hairline cracks, wandering downwards
    let x = cellNoise(k, 7, salt) * S;
    let y = cellNoise(k, 8, salt) * S * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 6; step++) {
      x += (cellNoise(k, step, salt + 2) - 0.5) * 14;
      y += 5 + cellNoise(k, step, salt + 3) * 8;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = alpha(p.wallMortar, 0.35);
  for (let k = 0; k < 160; k++) { // pits
    ctx.fillRect(cellNoise(k, 9, salt) * S, cellNoise(k, 10, salt) * S, 1.5, 1.5);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * An oval brilliant cut, like a real emerald: a flat table, a ring of crown
 * facets, the girdle, and a deep pavilion, made by turning a profile 12 times
 * round the axis (so the facets are flat), stretched into an oval, and stood
 * on its edge with the table towards +z. Each facet gets its own shade of
 * green as a vertex colour (deep, mid or bright, by a fixed hash), which is
 * what makes a cut stone sparkle; the table is the brightest.
 */
function ovalCut(): BufferGeometry {
  const profile = [[0, -0.13], [0.07, -0.085], [0.125, -0.015], [0.13, 0], [0.13, 0.012], [0.105, 0.042],
    [0.075, 0.06], [0, 0.06]].map(([x, y]) => new Vector2(x, y));
  const geo = new LatheGeometry(profile, 12).toNonIndexed();
  geo.scale(1, 1, 1.35); // oval (the long axis becomes vertical below)
  geo.rotateX(Math.PI / 2); // table (+y) towards +z
  geo.computeVertexNormals();
  return geo;
}

/**
 * Colours each triangle of a non-indexed geometry with one of the gem's
 * greens: faces looking forward (the table) bright, the rest picked by hash.
 */
function shadeFacets(geo: BufferGeometry, p: ThemePalette): BufferGeometry {
  const normals = geo.getAttribute('normal');
  const shades = [new Color(p.gemDark), new Color(p.gem), new Color(mix(p.gem, p.gemLight, 0.5)), new Color(p.gemDark)];
  const colours: number[] = [];
  for (let tri = 0; tri < normals.count / 3; tri++) {
    const facing = normals.getZ(tri * 3);
    const c = facing > 0.95 ? new Color(mix(p.gem, p.gemLight, 0.35))
      : shades[Math.floor(cellNoise(tri, 0, 91) * shades.length)];
    for (let v = 0; v < 3; v++) colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geo;
}

/** Sandstone with horizontal rings (the column shaft) or vertical ribs (the papyrus capital). */
function bandTexture(p: ThemePalette, stone: string, kind: 'rings' | 'ribs'): Texture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas is not available');
  }
  ctx.fillStyle = stone;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = alpha(p.wallMortar, 0.55);
  ctx.lineWidth = 3;
  for (let k = 0; k < 8; k++) {
    ctx.beginPath();
    if (kind === 'rings') {
      ctx.moveTo(0, k * 16 + 8);
      ctx.lineTo(128, k * 16 + 8);
    } else {
      ctx.moveTo(k * 16 + 8, 0);
      ctx.lineTo(k * 16 + 8, 128);
    }
    ctx.stroke();
  }
  ctx.fillStyle = alpha(p.wallMortar, 0.3);
  for (let k = 0; k < 200; k++) {
    ctx.fillRect(cellNoise(k, 0, 160) * 128, cellNoise(k, 1, 160) * 128, 2, 2);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(kind === 'rings' ? 3 : 2, kind === 'rings' ? 2 : 1);
  return tex;
}
