import { ThemeId } from '../theme/theme';

/** One chapter of story mode (ST1). */
export interface Chapter {
  /** 1 to 4. */
  number: number;
  /** The theme the chapter is drawn in. */
  theme: ThemeId;
  /** The level id sent to the server. */
  level: string;
  /** The chapter's title on its title card. */
  title: string;
  /** One line of story for its title card. */
  line: string;
}

/**
 * The four chapters, in order (ST1). MEDIUM twice is on purpose. The exit of
 * each leads to the entrance of the next (ST6): the transition card says so.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    number: 1, theme: 'catacombs', level: 'EASY', title: 'The Forgotten Catacombs',
    line: 'Beneath Kom el-Shoqafa, a lantern and a rope. Something old is awake down here.',
  },
  {
    number: 2, theme: 'library', level: 'MEDIUM', title: 'The Lost Library',
    line: 'A stair climbs from the tombs into shelves no scholar has read for two thousand years.',
  },
  {
    number: 3, theme: 'sunken', level: 'MEDIUM', title: 'The Sunken Alexandria',
    line: 'The library floor gives way to the sea. The old city sleeps under the harbour.',
  },
  {
    number: 4, theme: 'lighthouse', level: 'HARD', title: 'The Lighthouse of Pharos',
    line: 'Out of the water, into the ruins of the great tower. Its fire still burns.',
  },
];

/** Roman numerals for chapter titles. */
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
