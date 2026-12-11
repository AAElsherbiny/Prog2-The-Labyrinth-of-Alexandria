import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Group, Material, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  Sprite, SpriteMaterial,
} from 'three';
import { ThemePalette } from '../../theme/theme';
import { mix } from '../color';
import { drawCartouche } from '../canvas2d/secret-art';
import { Secret } from '../secret';
import { Piece } from './kit';
import { KitParts } from './kit-parts';

/** Where the plinth's front is, in the cell, for a catacomb statue (see CatacombsKit.furniture). */
const PLINTH = { z: 0.31, y: 0.056, width: 0.4, height: 0.085 };
/** Spilled coins, as offsets from the cell's centre (fixed, not random; matches 2D roughly). */
const SPILL: readonly [number, number][] = [
  [-0.28, 0.12], [-0.12, 0.28], [0.05, 0.1], [0.2, 0.3], [0.34, 0.08], [-0.04, -0.04], [-0.2, 0.4], [0.14, -0.08],
  [0.28, 0.2], [-0.34, 0.3],
];

/**
 * The 3D parts of story mode's secrets (EG1 to EG3), shared by the kits. Made
 * once and reused on every rebuild; KitParts frees them with the kit.
 */
export class SecretParts {
  private readonly gold: Material;
  private readonly leather: Material;
  private readonly pages: Material;
  private readonly dark: Material;
  private readonly halo: Material;
  private readonly cartouches = new Map<boolean, Material>();
  private readonly geo = {
    book: new BoxGeometry(0.09, 0.3, 0.26),
    band: new BoxGeometry(0.094, 0.02, 0.264),
    slot: new BoxGeometry(0.09, 0.3, 0.02),
    plate: new PlaneGeometry(PLINTH.width, PLINTH.height),
    coin: new CylinderGeometry(0.1, 0.1, 0.03, 18),
  };

  constructor(private readonly parts: KitParts, private readonly palette: ThemePalette) {
    Object.values(this.geo).forEach((g) => parts.keep(g));
    this.gold = parts.keep(new MeshStandardMaterial({
      color: '#e0b448', metalness: 0.7, roughness: 0.3, emissive: '#7a5410', emissiveIntensity: 0.9,
    }));
    this.leather = parts.keep(new MeshStandardMaterial({ color: '#6e241b', roughness: 0.75 }));
    this.pages = parts.keep(new MeshStandardMaterial({ color: '#e6d7b4', roughness: 0.9 }));
    this.dark = parts.keep(new MeshStandardMaterial({ color: '#0c0704', roughness: 1 }));
    this.halo = parts.sprite('#f0c76a', 0.35);
  }

  /**
   * The odd book (EG1): pulled half out of the shelf's south face, red leather,
   * gold bands, a faint gold glow; once taken, a dark slot in the row.
   *
   * @param found true once taken
   */
  book(found: boolean): Piece {
    const g = new Group();
    if (found) {
      const slot = this.parts.solid(this.geo.slot, this.dark);
      slot.position.set(0.08, 0.45, 0.505);
      g.add(slot);
      return { object: g };
    }
    // Leather on the spine and covers, page edges on top and the far end.
    const book = this.parts.solid(this.geo.book, [this.leather, this.leather, this.pages, this.leather, this.leather, this.pages]);
    book.position.set(0.08, 0.45, 0.5);
    g.add(book);
    for (const y of [0.36, 0.54]) {
      const band = this.parts.solid(this.geo.band, this.gold);
      band.position.set(0.08, y, 0.5);
      g.add(band);
    }
    const halo = new Sprite(this.halo as SpriteMaterial);
    halo.scale.set(0.5, 0.5, 1);
    halo.position.set(0.08, 0.45, 0.66);
    g.add(halo);
    return { object: g };
  }

  /**
   * The cartouche of names (EG2) on the front of the secret statue's plinth,
   * on its south side (the side the 2D view shows).
   *
   * @param found true once read (the signs turn gold)
   */
  cartouche(found: boolean): Piece {
    let mat = this.cartouches.get(found);
    if (!mat) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx) {
        throw new Error('2D canvas is not available');
      }
      const p = this.palette;
      ctx.fillStyle = mix(p.wallFace, p.wallLight, 0.3);
      ctx.fillRect(0, 0, 256, 64);
      drawCartouche(ctx, 122, 32, 220, 52, mix(p.wallFace, p.wallLight, 0.5), p.wallMortar, found);
      const tex = this.parts.keep(new CanvasTexture(c));
      tex.colorSpace = SRGBColorSpace;
      mat = this.parts.keep(new MeshStandardMaterial({
        map: tex, roughness: 0.85, emissive: found ? '#5a4010' : '#000000', emissiveIntensity: found ? 0.5 : 0,
      }));
      this.cartouches.set(found, mat);
    }
    const g = new Group();
    const plate = this.parts.solid(this.geo.plate, mat);
    plate.position.set(0, PLINTH.y, PLINTH.z);
    g.add(plate);
    return { object: g }; // faces south, like the secret statue (CatacombsKit.furniture)
  }

  /**
   * The coin stack (EG3): a tall column of gold coins leaning more the higher
   * it goes; once stepped on, coins spilled over the sand and two left standing.
   *
   * @param found true once spilled
   */
  coins(found: boolean): Piece {
    const g = new Group();
    const coin = (x: number, y: number, z: number, tilt = 0) => {
      const m = this.parts.solid(this.geo.coin, this.gold);
      m.position.set(x, y, z);
      m.rotation.z = tilt;
      g.add(m);
    };
    if (found) {
      SPILL.forEach(([x, z], i) => coin(x, 0.017, z, (i % 3) * 0.08));
      coin(0, 0.017, 0.02);
      coin(0, 0.047, 0.02);
      return { object: g };
    }
    const n = 14;
    for (let i = 0; i < n; i++) {
      const lean = (i / n) ** 1.6 * 0.22;
      coin(lean, 0.017 + i * 0.031, 0, -(i / n) * 0.25);
    }
    return { object: g };
  }
}
