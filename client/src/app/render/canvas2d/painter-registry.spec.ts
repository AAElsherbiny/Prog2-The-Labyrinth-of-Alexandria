import { describe, expect, it } from 'vitest';
import { CATACOMBS } from '../../theme/themes/catacombs.theme';
import { LIBRARY } from '../../theme/themes/library.theme';
import { LIGHTHOUSE } from '../../theme/themes/lighthouse.theme';
import { SUNKEN } from '../../theme/themes/sunken.theme';
import { ThemeId } from '../../theme/theme';
import { toScene } from '../scene';
import { stateFrom } from '../testing/state-builder';
import { SceneCell } from '../scene';
import { CatacombsPainter, friezeAt, sliceOf } from './catacombs.painter';
import { LibraryPainter } from './library.painter';
import { painterFor } from './painter-registry';
import { LighthousePainter } from './lighthouse.painter';
import { SunkenPainter } from './sunken.painter';
import { FURNITURE, TilePainter, WallStyle } from './tile-painter';

const wallsIn = (size: number): SceneCell[] =>
  Array.from({ length: size * size }, (_, i) => ({ x: i % size, y: Math.floor(i / size), type: 'WALL' as const, lit: true }));

describe('painterFor', () => {
  it('gives each theme its painter', () => {
    expect(painterFor(CATACOMBS)).toBeInstanceOf(CatacombsPainter);
    expect(painterFor(LIBRARY)).toBeInstanceOf(LibraryPainter);
    expect(painterFor(SUNKEN)).toBeInstanceOf(SunkenPainter);
    expect(painterFor(LIGHTHOUSE)).toBeInstanceOf(LighthousePainter);
  });

  it('refuses a theme with no painter', () => {
    expect(() => painterFor({ ...LIBRARY, id: 'atlantis' as ThemeId })).toThrowError(/No 2D painter/);
  });
});

describe('wall styles (TH18)', () => {
  const library = new LibraryPainter(LIBRARY.palette);

  it('gives the catacombs plain stone mostly, with reliefs, murals, statues and columns', () => {
    const catacombs = new CatacombsPainter(CATACOMBS.palette);
    const counts = new Map<WallStyle, number>();
    for (const c of wallsIn(40)) {
      const s = catacombs.wallStyle(c);
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['apis', 'frieze2a', 'frieze2b', 'frieze3a', 'frieze3b', 'frieze3c',
      'mural', 'offering', 'pillar', 'statue', 'stone']);
    expect(Math.max(...counts.values())).toBe(counts.get('stone'));
  });

  it('lays long carvings as unbroken runs of 2 or 3 walls, slices in order (TH18)', () => {
    for (let y = 0; y < 40; y++) {
      let run: number[] = [];
      for (let x = -8; x <= 41; x++) {
        const slice = friezeAt(x, y);
        if (slice) {
          expect(slice.part).toBe(run.length); // each run starts at slice 0 and counts up
          run.push(x);
          if (run.length === slice.length) {
            expect(friezeAt(x + 1, y)?.part ?? 0).toBe(0); // the next wall is not part of this run
            run = [];
          }
        } else {
          expect(run).toEqual([]); // a run never stops halfway
        }
      }
    }
    const catacombs = new CatacombsPainter(CATACOMBS.palette);
    const style = catacombs.wallStyle(wallsIn(1)[0]);
    expect(sliceOf(style) === null).toBe(friezeAt(0, 0) === null);
    expect(sliceOf('stone')).toBeNull();
    expect(sliceOf('frieze3b')).toEqual({ length: 3, part: 1 });
  });

  it('decorates only plain catacomb stone (lamps, winged disks, niches)', () => {
    const catacombs = new CatacombsPainter(CATACOMBS.palette);
    for (const c of wallsIn(40)) {
      const d = catacombs.decorationOf(c);
      if (catacombs.wallStyle(c) !== 'stone') expect(d).toBeNull();
      if (d) expect(['lamp', 'winged-disk', 'niche']).toContain(d);
    }
  });

  it('gives the same style to the same cell every time (a hash, not a draw)', () => {
    for (const c of wallsIn(10)) {
      expect(library.wallStyle({ ...c })).toBe(library.wallStyle(c));
    }
  });

  it('uses every library style, with bookshelves the most common', () => {
    const counts = new Map<WallStyle, number>();
    for (const c of wallsIn(40)) {
      const s = library.wallStyle(c);
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['charred', 'desk', 'fallen', 'panel', 'scrolls', 'shelf']); // 'fallen' is drawn as a shelf in 2D
    const shelves = counts.get('shelf') ?? 0;
    expect(Math.max(...counts.values())).toBe(shelves);
  });

  it('hangs paintings and lamps only on panels, ladders only on shelves, nothing on furniture', () => {
    for (const c of wallsIn(40)) {
      const style = library.wallStyle(c);
      const d = library.decorationOf(c);
      if (FURNITURE.has(style) || style === 'scrolls' || style === 'charred') expect(d).toBeNull();
      if (d === 'ladder') expect(style).toBe('shelf');
      if (d && d !== 'ladder') expect(style).toBe('panel');
    }
  });

  it('gives the sunken city broken ruin mostly, with holes, coral, columns, chests and one ship (TH21)', () => {
    const sunken = new SunkenPainter(SUNKEN.palette);
    // A solid block of wall round an entrance, every cell known.
    const rows = Array.from({ length: 40 }, (_, y) => '#'.repeat(40).split('').map((ch, x) => (x === 20 && y === 20 ? 'S' : ch)).join(''));
    const scene = toScene(stateFrom(rows, { x: 20, y: 20 }, 60));
    const counts = new Map<WallStyle, number>();
    for (const c of scene.cells) {
      if (c?.type !== 'WALL') continue;
      const s = sunken.wallStyle(c, scene);
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['chest', 'column', 'coral', 'holed', 'ruin', 'ship-bow', 'ship-stern']);
    expect(counts.get('ship-bow')).toBe(1);
    expect(counts.get('ship-stern')).toBe(1);
    expect(Math.max(...counts.values())).toBe(counts.get('ruin'));
    expect(sunken.decorationOf()).toBeNull();
  });

  it('gives the lighthouse limestone mostly, with windows (outer wall only), arches, a few objects, braziers and charts', () => {
    const lighthouse = new LighthousePainter(LIGHTHOUSE.palette);
    const rows = Array.from({ length: 40 }, (_, y) => '#'.repeat(40).split('').map((ch, x) => (x === 20 && y === 20 ? 'S' : ch)).join(''));
    const scene = toScene(stateFrom(rows, { x: 20, y: 20 }, 60));
    const counts = new Map<WallStyle, number>();
    const decorations = new Set<string>();
    let walls = 0;
    for (const c of scene.cells) {
      if (c?.type !== 'WALL') continue;
      walls++;
      const style = lighthouse.wallStyle(c, scene);
      counts.set(style, (counts.get(style) ?? 0) + 1);
      if (style === 'window') expect(c.x === 0 || c.y === 0 || c.x === 39 || c.y === 39).toBe(true); // looks out to sea
      const d = lighthouse.decorationOf(c, scene);
      if (d) {
        decorations.add(d);
        expect(style).toBe('limestone'); // hung on plain walls only
      }
    }
    expect([...counts.keys()].sort()).toEqual(['arch', 'firewood', 'hoist', 'limestone', 'ropes', 'stairs', 'window']);
    const objects = ['firewood', 'hoist', 'ropes', 'stairs'].reduce((n, s) => n + (counts.get(s as WallStyle) ?? 0), 0);
    expect(objects / walls).toBeLessThan(0.1); // walls are the main thing
    expect([...decorations].sort()).toEqual(['astrolabe', 'brazier', 'star-chart', 'temple-plan', 'world-map']);
  });

  it('puts the lighthouse tower beside the maze, outside it (TH12)', () => {
    const lighthouse = new LighthousePainter(LIGHTHOUSE.palette);
    // From (1,1) the first view looks down (south): 2D puts the tower north instead, nearest the entrance.
    const scene = toScene(stateFrom(['#####', '#S..#', '#...#', '#####'], { x: 1, y: 1 }));
    const mark = lighthouse.landmark(scene);
    expect(mark).not.toBeNull();
    expect(mark!.bounds.y1).toBeLessThan(0); // north of the maze, not over it
    const plain: TilePainter = new CatacombsPainter(CATACOMBS.palette);
    expect(plain.landmark).toBeUndefined(); // only the lighthouse has one
  });
});
