import { ThemeDefinition } from '../theme';

const ASSETS = 'assets/themes';

/**
 * Theme 4, story chapter 4: the fortress island at the foot of the Lighthouse
 * of Pharos, at night (TH12). Moonlit limestone, bronze, the sea beyond the
 * walls; the tower itself stands outside the maze.
 */
export const LIGHTHOUSE: ThemeDefinition = {
  id: 'lighthouse',
  title: 'The Lighthouse of Pharos',
  tagline: 'The fortress at the foot of the great tower, by night',
  enemyName: 'Ghost',
  gemName: 'Sea opal',
  heroMotion: 'walk',
  hero: { sprite: `${ASSETS}/shared/hero.png`, model: `${ASSETS}/shared/hero.glb`, height: 0.78, modelYaw: 0 },
  enemy: {
    sprite: `${ASSETS}/lighthouse/ghost.png`, model: `${ASSETS}/lighthouse/ghost.glb`, height: 1.0, modelYaw: 0,
    opacity: 0.82, glow: '#cfe4ff',
  },
  palette: {
    background: '#03050a',
    floor: '#555149', floorGap: '#22201c', floorLight: '#77726a',
    wallTop: '#a39e91', wallFace: '#4f4c46', wallMortar: '#2b2926', wallLight: '#d6d1c4',
    wellRim: '#6b5438', pit: '#020203',
    // the vortex in sea green with a gold edge (TH19)
    loophole: '#22a08e', loopholeGlow: '#e3b64c',
    exitLight: '#cfdcf5', entrance: '#7f6c50',
    // a black opal: green fire over deep blue, flashes of deep red (accent 7)
    gem: '#36b24a', gemLight: '#c4ff9c', gemDark: '#0c1a4a',
    lantern: '#ffb85c', lanternGlow: '#ff9a3c',
    shade: 'rgba(3, 4, 9, 0.86)',
    lampFlame: '#ffbe55',
    parchment: '#d8cfb8',
    // bronze, verdigris, terracotta, sea, moonlight, rope, beacon fire, the opal's red
    accents: ['#b0753a', '#4f9a8a', '#a5532e', '#1f4b66', '#c9d6ec', '#8a7552', '#ff9a3c', '#8e1530'],
  },
};
