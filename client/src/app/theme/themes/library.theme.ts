import { ThemeDefinition } from '../theme';

const ASSETS = 'assets/themes';

/**
 * Theme 2, story chapter 2: the Lost Library of Alexandria. Dark wood, parchment
 * and oil-lamp light; walls are mostly bookshelves and scroll racks, with reading
 * desks, panelled walls with paintings, and fire-damaged corners (TH18).
 */
export const LIBRARY: ThemeDefinition = {
  id: 'library',
  title: 'The Lost Library',
  tagline: 'Shelves, scrolls and ash in the Library of Alexandria',
  enemyName: 'Library Guardian',
  gemName: 'Blue stone',
  heroMotion: 'walk',
  hero: { sprite: `${ASSETS}/shared/hero.png`, model: `${ASSETS}/shared/hero.glb`, height: 0.78, modelYaw: 0 },
  enemy: {
    sprite: `${ASSETS}/library/guardian.png`, model: `${ASSETS}/library/guardian.glb`, height: 1.0, modelYaw: 0,
  },
  palette: {
    background: '#040302',
    floor: '#6a4428', floorGap: '#22150b', floorLight: '#8a5c34',
    wallTop: '#2a1a0d', wallFace: '#2c1a0d', wallMortar: '#140b05', wallLight: '#b8875a',
    wellRim: '#5a3a20', pit: '#020101',
    loophole: '#2a1745', loopholeGlow: '#8a6ad8',
    exitLight: '#ffe6b0', entrance: '#8a6a48',
    gem: '#2f7dff', gemLight: '#b5dcff', gemDark: '#0a2a6e',
    lantern: '#ffb85c', lanternGlow: '#ff9a3c',
    shade: 'rgba(5, 3, 2, 0.84)',
    lampFlame: '#ffcf70',
    parchment: '#dcc79e',
    // book spines and paint: oxblood, forest, ochre, navy, tan, plum, olive, rust
    accents: ['#7a2e24', '#2f4a3a', '#8a6f2a', '#33405e', '#8a6a3a', '#5c2a3a', '#4f5f30', '#8a4a1e'],
  },
};
