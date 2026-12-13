/** The ids of the six achievements of story mode (EG5). */
export type AchievementId = 'knowledge' | 'honours' | 'stack-overflow' | 'singleton' | 'untouched' | 'off-by-one';

/** One achievement: its name, a hint while locked, and what it says once unlocked. */
export interface Achievement {
  id: AchievementId;
  title: string;
  /** Shown while locked: a nudge, not the answer. */
  hint: string;
  /** Shown once unlocked. */
  done: string;
}

/** All six, in the order of the story. */
export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'honours', title: 'Buried with honours', hint: 'A plinth with a name…', done: "Read the builders' names" },
  { id: 'knowledge', title: 'Knowledge from the past', hint: "A book that doesn't belong", done: 'Found the DSA 1 notes' },
  { id: 'stack-overflow', title: 'Stack Overflow', hint: 'Too much, too high', done: 'Toppled the coin stack' },
  { id: 'singleton', title: 'There can be only one', hint: 'Stop and admire it', done: 'Watched the Pharos' },
  { id: 'untouched', title: 'Untouched', hint: 'Escape without a scratch', done: 'Finished the story without losing a life' },
  { id: 'off-by-one', title: 'Off by one', hint: 'Escape by a whisker', done: 'Finished the story with one life left' },
];

/**
 * Looks an achievement up by id.
 *
 * @param id one of the six ids
 * @return its definition
 */
export function achievement(id: AchievementId): Achievement {
  return ACHIEVEMENTS.find((a) => a.id === id)!;
}
