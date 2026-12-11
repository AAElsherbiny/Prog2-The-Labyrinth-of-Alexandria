import {
  BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { ThemePalette } from '../../../theme/theme';
import { carpetLook, carpeted } from '../../canvas2d/library.painter';
import { WallStyle } from '../../canvas2d/tile-painter';
import { Scene, SceneCell, cellNoise } from '../../scene';
import { Piece, ThemeKit3D } from '../kit';
import { Secret } from '../../secret';
import { SecretParts } from '../secret-parts';
import { KitParts, towardsOpen } from '../kit-parts';
import { carpetTexture } from '../textures';
import {
  charredTexture, panelTexture, plankFloorTexture, scrollRackTexture, shelfTexture, woodTopTexture,
} from './library.textures';

/**
 * The Lost Library in 3D (TH18). Most walls are bookshelves; some are scroll
 * racks, panelled walls (paintings and lamps hang there as decals), or burnt
 * shelves. A few wall cells are furniture instead of a block: a reading desk
 * with a lit candle and a chair, or a toppled bookcase with its books spilled.
 * They are still WALL cells: nobody can walk through them.
 */
export class LibraryKit implements ThemeKit3D {
  private readonly parts: KitParts;
  /** Story mode's secret in this theme (EG1 to EG3). */
  private readonly secretParts: SecretParts;
  readonly floor: Material;
  private readonly walls = new Map<WallStyle, Material[]>();
  private readonly seeThrough = new Map<WallStyle, Material[]>();
  /** One material per book colour, made once (rebuilding happens every turn). */
  private readonly bookMats: Material[];
  private readonly mats: {
    wood: Material; darkWood: Material; parchment: Material; candle: Material; pit: Material; broken: Material;
    shelf: Material; door: Material; gem: Material; gemGlow: SpriteMaterial; flame: SpriteMaterial;
  };
  private readonly geo = {
    tableTop: new BoxGeometry(0.86, 0.06, 0.58),
    tableLeg: new BoxGeometry(0.06, 0.56, 0.06),
    seat: new BoxGeometry(0.32, 0.04, 0.3),
    back: new BoxGeometry(0.32, 0.4, 0.04),
    chairLeg: new BoxGeometry(0.04, 0.34, 0.04),
    page: new BoxGeometry(0.17, 0.012, 0.24),
    candle: new CylinderGeometry(0.025, 0.028, 0.12, 8),
    scroll: new CylinderGeometry(0.035, 0.035, 0.3, 10).rotateZ(Math.PI / 2),
    rod: new CylinderGeometry(0.012, 0.012, 0.38, 6).rotateZ(Math.PI / 2),
    fallenCase: new BoxGeometry(0.92, 0.28, 0.45),
    book: new BoxGeometry(0.14, 0.05, 0.1),
    board: new BoxGeometry(0.1, 0.03, 0.2),
    step: new BoxGeometry(0.82, 0.1, 0.2),
    leaf: new BoxGeometry(0.34, 1.05, 0.05),
    gem: new IcosahedronGeometry(0.12, 0),
    carpet: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  };
  /** Carpet materials, one per look (edges, holes, seed), made when first needed. */
  private readonly carpets = new Map<string, Material>();

  constructor(private readonly palette: ThemePalette) {
    const p = palette;
    const k = this.parts = new KitParts(p);
    this.secretParts = new SecretParts(k, p);
    Object.values(this.geo).forEach((g) => k.keep(g));
    const standard = (opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
      k.keep(new MeshStandardMaterial({ roughness: 0.85, ...opts }));
    this.floor = standard({ map: k.keep(plankFloorTexture(p)), roughness: 0.8 });
    const top = standard({ map: k.keep(woodTopTexture(p)) });
    const block = (side: Material) => [side, side, top, top, side, side];
    const styles: [WallStyle, Material[]][] = [
      ['shelf', block(standard({ map: k.keep(shelfTexture(p, 11)) }))],
      ['scrolls', block(standard({ map: k.keep(scrollRackTexture(p)) }))],
      ['panel', block(standard({ map: k.keep(panelTexture(p)) }))],
      ['charred', block(standard({ map: k.keep(charredTexture(p)), roughness: 1 }))],
    ];
    for (const [style, mats] of styles) {
      this.walls.set(style, mats);
      this.seeThrough.set(style, k.seeThrough(mats));
    }
    this.mats = {
      wood: standard({ color: p.wallLight }),
      darkWood: standard({ color: p.wallTop }),
      parchment: standard({ color: p.parchment, roughness: 0.95 }),
      candle: standard({ color: p.parchment, emissive: p.lampFlame, emissiveIntensity: 0.15 }),
      pit: k.keep(new MeshBasicMaterial({ color: p.pit })),
      broken: standard({ color: p.floorLight }),
      shelf: this.walls.get('shelf')![0],
      door: standard({ color: p.wallTop, roughness: 0.7 }),
      gem: standard({ color: p.gem, emissive: p.gem, emissiveIntensity: 0.8, roughness: 0.2, flatShading: true }),
      gemGlow: k.sprite(p.gem, 0.85),
      flame: k.sprite(p.lampFlame),
    };
    this.bookMats = p.accents.map((c) => standard({ color: c, roughness: 0.8 }));
  }

  wallMaterials(style: WallStyle, seeThrough: boolean): Material[] {
    const map = seeThrough ? this.seeThrough : this.walls;
    return map.get(style) ?? map.get('shelf')!;
  }

  furniture(style: WallStyle, cell: SceneCell): Piece {
    return style === 'desk' ? this.desk(cell) : this.fallen(cell);
  }

  /** A hole broken through the boards, splinters pointing down into the dark. */
  well(cell: SceneCell): Piece {
    const g = new Group();
    const pit = new Mesh(this.parts.geo.disc, this.mats.pit);
    pit.position.y = 0.012;
    g.add(pit);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + cellNoise(cell.x, cell.y, 50 + i);
      const board = this.parts.solid(this.geo.board, this.mats.broken);
      board.position.set(Math.cos(a) * 0.33, 0.0, Math.sin(a) * 0.33);
      board.rotation.set(0, -a + Math.PI / 2, 0);
      board.rotateX(0.35 + cellNoise(cell.x, cell.y, 60 + i) * 0.3); // dipping into the hole
      g.add(board);
    }
    return { object: g };
  }

  loophole(cell: SceneCell): Piece {
    return this.parts.vortexPiece(cell);
  }

  /** Stone steps rising from the catacombs below, away from the open side, with daylight. */
  entrance(cell: SceneCell, scene: Scene): Piece {
    const g = new Group();
    const steps = new Group();
    for (let s = 0; s < 4; s++) {
      const step = this.parts.solid(this.geo.step, this.mats.broken);
      step.position.set(0, 0.05 + s * 0.1, 0.3 - s * 0.2);
      steps.add(step);
    }
    steps.rotation.y = towardsOpen(cell, scene);
    g.add(steps, this.parts.daylightPool());
    return { object: g };
  }

  /** A doorway with its two doors swung open on daylight. */
  exit(cell: SceneCell, scene: Scene): Piece {
    const g = new Group();
    const door = this.parts.doorway(cell, scene, this.mats.darkWood, this.mats.darkWood);
    for (const side of [-1, 1]) {
      const leaf = this.parts.solid(this.geo.leaf, this.mats.door);
      const hinge = new Group();
      hinge.position.set(side * 0.33, 0.53, 0.04);
      leaf.position.set(-side * 0.17, 0, 0);
      hinge.rotation.y = side * 1.1; // swung open
      hinge.add(leaf);
      door.add(hinge);
    }
    g.add(door, this.parts.daylightPool());
    return { object: g };
  }

  /** A dropped scroll on about one floor cell in twelve (the same cells as in 2D). */
  /** A dropped scroll on about one floor cell in twelve, and the old carpets (as in 2D). */
  floorDetail(cell: SceneCell): Piece | null {
    if (cell.type !== 'FLOOR') {
      return null;
    }
    const scroll = cellNoise(cell.x, cell.y, 75) < 0.08;
    const carpet = carpeted(cell.x, cell.y);
    if (!scroll && !carpet) {
      return null;
    }
    const g = new Group();
    if (carpet) {
      const rug = new Mesh(this.geo.carpet, this.carpetMaterial(cell));
      rug.position.y = 0.006; // just above the boards
      rug.receiveShadow = true;
      g.add(rug);
    }
    if (scroll) {
      const s = new Group();
      s.add(this.scroll());
      s.position.set(0, 0.006, 0.12);
      s.rotation.y = cellNoise(cell.x, cell.y, 76) * Math.PI;
      g.add(s);
    }
    return { object: g };
  }

  /**
   * The carpet material for a cell. Cells that look alike (same border sides,
   * same rips) share one, so there are at most a few dozen however big the maze.
   */
  private carpetMaterial(cell: SceneCell): Material {
    const look = carpetLook(cell.x, cell.y);
    const e = look.edges;
    const key = `${+e.n}${+e.e}${+e.s}${+e.w}|${look.seed}`;
    let mat = this.carpets.get(key);
    if (!mat) {
      const map = this.parts.keep(carpetTexture(this.palette, e, look.holes, look.seed));
      mat = this.parts.keep(new MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 1 }));
      this.carpets.set(key, mat);
    }
    return mat;
  }

  gem(): Object3D {
    const g = new Group();
    const stone = this.parts.solid(this.geo.gem, this.mats.gem);
    stone.scale.set(1, 1.15, 1);
    const halo = new Sprite(this.mats.gemGlow);
    halo.scale.set(0.9, 0.9, 1);
    g.add(stone, halo);
    return g;
  }

  secret(secret: Secret, cell: SceneCell, scene: Scene): Piece | null {
    return this.secretParts.book(secret.found);
  }

  dispose(): void {
    this.parts.dispose();
  }

  /** A reading desk: open book, scroll, candle (a real lamp), and a chair pulled out. */
  private desk(cell: SceneCell): Piece {
    const g = new Group();
    const top = this.parts.solid(this.geo.tableTop, this.mats.wood);
    top.position.y = 0.59;
    g.add(top);
    for (const [x, z] of [[-0.37, -0.24], [0.37, -0.24], [-0.37, 0.24], [0.37, 0.24]]) {
      const leg = this.parts.solid(this.geo.tableLeg, this.mats.darkWood);
      leg.position.set(x, 0.28, z);
      g.add(leg);
    }
    for (const side of [-1, 1]) { // the open book, pages tilted up a little
      const page = this.parts.solid(this.geo.page, this.mats.parchment);
      page.position.set(side * 0.09, 0.63, 0);
      page.rotation.z = -side * 0.12;
      g.add(page);
    }
    const scroll = this.scroll();
    scroll.position.set(-0.28, 0.66, 0.16);
    g.add(scroll);
    const candle = this.parts.solid(this.geo.candle, this.mats.candle);
    candle.position.set(0.3, 0.68, -0.16);
    const flame = new Sprite(this.mats.flame);
    flame.position.set(0.3, 0.78, -0.16);
    flame.scale.set(0.3, 0.3, 1);
    g.add(candle, flame);
    // the chair, pulled out from the desk
    const chair = new Group();
    const seat = this.parts.solid(this.geo.seat, this.mats.darkWood);
    seat.position.y = 0.34;
    const back = this.parts.solid(this.geo.back, this.mats.darkWood);
    back.position.set(0, 0.56, 0.14);
    chair.add(seat, back);
    for (const [x, z] of [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]]) {
      const leg = this.parts.solid(this.geo.chairLeg, this.mats.darkWood);
      leg.position.set(x, 0.17, z);
      chair.add(leg);
    }
    chair.position.set(0.05, 0, 0.42);
    chair.rotation.y = 0.25;
    g.add(chair);
    const turn = Math.floor(cellNoise(cell.x, cell.y, 77) * 4) * (Math.PI / 2);
    g.rotation.y = turn;
    // The lamp's light position is in world space; the renderer adds the cell's position.
    const lampAt = new Vector3(0.3, 0.95, -0.16).applyAxisAngle(new Vector3(0, 1, 0), turn);
    return { object: g, lamps: [{ flame, position: lampAt, phase: cellNoise(cell.x, cell.y, 60) * 1000 }] };
  }

  /** A bookcase lying on its back, books and a scroll spilled round it. */
  private fallen(cell: SceneCell): Piece {
    const g = new Group();
    const shelf = this.parts.solid(this.geo.fallenCase, [
      this.mats.darkWood, this.mats.darkWood, this.mats.shelf, this.mats.darkWood, this.mats.darkWood, this.mats.darkWood,
    ]);
    shelf.position.y = 0.14;
    shelf.rotation.set(0, (cellNoise(cell.x, cell.y, 78) - 0.5) * 1.2, 0.08);
    g.add(shelf);
    for (let i = 0; i < 6; i++) {
      const book = this.parts.solid(this.geo.book, this.bookMats[i % Math.max(1, this.bookMats.length)] ?? this.mats.wood);
      const a = cellNoise(cell.x, cell.y, 100 + i) * Math.PI * 2;
      book.position.set(Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.34);
      book.rotation.y = cellNoise(cell.x, cell.y, 120 + i) * Math.PI;
      g.add(book);
    }
    const scroll = this.scroll();
    scroll.position.set(0.25, 0.035, 0.36);
    g.add(scroll);
    return { object: g };
  }

  /** A rolled scroll on its wooden rod. */
  private scroll(): Group {
    const g = new Group();
    const body = this.parts.solid(this.geo.scroll, this.mats.parchment);
    const rod = this.parts.solid(this.geo.rod, this.mats.darkWood);
    g.add(body, rod);
    g.position.y = 0.035;
    return g;
  }
}
