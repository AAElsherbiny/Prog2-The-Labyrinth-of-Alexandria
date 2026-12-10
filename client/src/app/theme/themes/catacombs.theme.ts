import { ThemeDefinition } from '../theme';

const ASSETS = 'assets/themes';

/** Theme 1, story chapter 1: the Forgotten Catacombs of Kom El-Shoqafa. */
export const CATACOMBS: ThemeDefinition = {
  id: 'catacombs',
  title: 'The Forgotten Catacombs',
  tagline: 'Sandstone galleries beneath Kom El-Shoqafa',
  enemyName: 'Mummy',
  gemName: 'Emerald',
  heroMotion: 'walk',
  hero: { sprite: `${ASSETS}/shared/hero.png`, model: `${ASSETS}/shared/hero.glb`, height: 0.78, modelYaw: 0 },
  enemy: {
    sprite: `${ASSETS}/catacombs/mummy.png`, model: `${ASSETS}/catacombs/mummy.glb`, height: 0.92, modelYaw: 0,
  },
  palette: {
    background: '#050302',
    floor: '#5c4029', floorGap: '#24180e', floorLight: '#7a5a3a',
    wallTop: '#a8834f', wallFace: '#4f3520', wallMortar: '#3a2817', wallLight: '#d4b07a',
    wellRim: '#7d6243', pit: '#020101',
    loophole: '#0f3431', loopholeGlow: '#2c8a80',
    exitLight: '#ffe3a3', entrance: '#a68255',
    gem: '#16a34a', gemLight: '#86efac', gemDark: '#065f2c',
    lantern: '#ffb85c', lanternGlow: '#ff9a3c',
    shade: 'rgba(6, 3, 1, 0.82)',
    lampFlame: '#ffcf70',
    parchment: '#d8c39a',
    // tomb paint: red ochre, malachite green, Egyptian blue, yellow ochre, umber
    accents: ['#9a3324', '#3f7a52', '#2f5a8a', '#c4912e', '#5a3a28'],
  },
};
