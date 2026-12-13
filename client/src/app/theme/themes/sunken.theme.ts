import { ThemeDefinition } from '../theme';

const ASSETS = 'assets/themes';

/**
 * Theme 3, story chapter 3: the Sunken Alexandria, the drowned ruins near
 * Abu Qir Bay. The diver swims; the siren drifts; the gem is a glowing pearl.
 * Walls are algae-covered Greco-Roman stone, some broken open with fish inside,
 * some grown over with coral; broken columns, treasure chests and one shipwreck
 * stand among them (TH18, TH21). Everything is seen through blue water (TH22).
 */
export const SUNKEN: ThemeDefinition = {
  id: 'sunken',
  title: 'The Sunken Alexandria',
  tagline: 'Drowned ruins, coral and wrecks in Abu Qir Bay',
  enemyName: 'Siren',
  gemName: 'Pearl',
  heroMotion: 'swim',
  hero: { sprite: `${ASSETS}/sunken/diver.png`, model: `${ASSETS}/sunken/diver.glb`, height: 0.8, modelYaw: 0 },
  enemy: { sprite: `${ASSETS}/sunken/siren.png`, model: `${ASSETS}/sunken/siren.glb`, height: 1.0, modelYaw: 0 },
  atmosphere: { tint: 'rgba(6, 52, 92, 0.26)', water: '#010c13' },
  palette: {
    background: '#020c14',
    floor: '#37443f', floorGap: '#15201b', floorLight: '#56665d',
    wallTop: '#465957', wallFace: '#2a3a3d', wallMortar: '#121c1e', wallLight: '#88a299',
    wellRim: '#37443f', pit: '#01070c',
    // the current's vortex in coral colours (TH19): pink arms, an orange edge
    loophole: '#d9486a', loopholeGlow: '#f2875a',
    exitLight: '#c6f1ff', entrance: '#9aa79d',
    gem: '#f1eee4', gemLight: '#ffffff', gemDark: '#aab7c4',
    lantern: '#ffe7b0', lanternGlow: '#ffd27a',
    shade: 'rgba(1, 6, 11, 0.9)',
    lampFlame: '#9ff3ff',
    parchment: '#d8d2bd',
    // coral orange, coral pink, fish yellow, sea teal, sea-fan purple, algae green, deep algae, gold
    accents: ['#e2734f', '#d9486a', '#f2c14e', '#4fb3a6', '#8a5cc7', '#4f9a52', '#2f6b3a', '#e8b84a'],
  },
};
