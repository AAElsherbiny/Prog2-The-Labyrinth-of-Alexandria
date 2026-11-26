package com.alexu.cse223.labyrinth.domain.strategy;

/**
 * One difficulty level of the game: its id, how many enemies it has, and how those enemies move.
 *
 * <p>Each level is its own class (for example {@code EasyLevel}, {@code HardLevel}). Adding a
 * new level means writing one new class and registering it; no existing class changes
 * (spec 2.3). {@link #newStrategy()} is a Factory Method: every implementation decides which
 * concrete {@link EnemyMovementStrategy} to create.
 *
 * <p>Owner: D.
 */
public interface LevelDefinition {

    /**
     * Returns the id clients use to choose this level, for example {@code "HARD"}.
     *
     * @return a non-blank id, unique among all registered levels (compared case-insensitively)
     */
    String id();

    /**
     * Returns how many enemies a game on this level starts with (decision D4).
     *
     * @return the number of enemies, at least 2 (spec FAQ)
     */
    int enemyCount();

    /**
     * Creates the movement strategy for one enemy on this level.
     *
     * <p>Called once per enemy when a game is created. Anything the strategy needs (a
     * {@code PathFinder}, a sensing radius) is given to the level through its constructor.
     *
     * @return a new, non-null strategy
     */
    EnemyMovementStrategy newStrategy();
}
