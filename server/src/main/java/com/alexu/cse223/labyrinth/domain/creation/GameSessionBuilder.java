package com.alexu.cse223.labyrinth.domain.creation;

import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;

/**
 * Builder that assembles a new {@link GameSession} from its required and optional parts.
 *
 * <p>Required: {@link #maze(Maze)} and {@link #level(LevelDefinition)}. Optional, with defaults:
 * seed, game id, random source, enemy count. Use one builder per game:
 *
 * <pre>{@code
 * GameSession s = new GameSessionBuilder(enemyFactory).maze(m).level(hard).seed(42L).build();
 * }</pre>
 *
 * <p>Owner: B. Day-1 stub: the bodies are filled in during the week.
 */
public class GameSessionBuilder {

    /**
     * Creates a builder that uses the given factory to create the enemies.
     *
     * @param enemyFactory creates the enemies in {@link #build()}; must not be null
     */
    public GameSessionBuilder(EnemyFactory enemyFactory) {
        throw new UnsupportedOperationException("TODO B: GameSessionBuilder constructor");
    }

    /**
     * Sets the maze to play on. Required.
     *
     * @param maze a validated maze
     * @return this builder, for chaining
     */
    public GameSessionBuilder maze(Maze maze) {
        throw new UnsupportedOperationException("TODO B: maze");
    }

    /**
     * Sets the difficulty level. Required.
     *
     * @param level the level; supplies the enemy count and strategies
     * @return this builder, for chaining
     */
    public GameSessionBuilder level(LevelDefinition level) {
        throw new UnsupportedOperationException("TODO B: level");
    }

    /**
     * Sets the seed. The same seed, maze and level always produce the same game.
     *
     * @param seed any value
     * @return this builder, for chaining
     */
    public GameSessionBuilder seed(long seed) {
        throw new UnsupportedOperationException("TODO B: seed");
    }

    /**
     * Sets the game id. If never called, {@link #build()} uses a random UUID.
     *
     * @param gameId a non-blank id
     * @return this builder, for chaining
     */
    public GameSessionBuilder gameId(String gameId) {
        throw new UnsupportedOperationException("TODO B: gameId");
    }

    /**
     * Replaces the random source, mainly for tests (for example a scripted one). If never called,
     * {@link #build()} uses a seeded source built from {@link #seed(long)}.
     *
     * @param randomSource the source of all randomness in this game
     * @return this builder, for chaining
     */
    public GameSessionBuilder randomSource(RandomSource randomSource) {
        throw new UnsupportedOperationException("TODO B: randomSource");
    }

    /**
     * Overrides the number of enemies. If never called, the level's
     * {@link LevelDefinition#enemyCount()} is used.
     *
     * @param enemyCount number of enemies; not negative
     * @return this builder, for chaining
     */
    public GameSessionBuilder enemyCount(int enemyCount) {
        throw new UnsupportedOperationException("TODO B: enemyCount");
    }

    /**
     * Checks the parts and creates the session: random source, hero on the entrance, enemies from
     * the factory, in that order so a seed always replays identically.
     *
     * @return a new session with turn 0, 3 lives and no outcome
     * @throws IllegalStateException if the maze or the level was not set
     */
    public GameSession build() {
        throw new UnsupportedOperationException("TODO B: build");
    }
}
