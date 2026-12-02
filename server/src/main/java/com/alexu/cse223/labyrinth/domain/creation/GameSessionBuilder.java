package com.alexu.cse223.labyrinth.domain.creation;

import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.random.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Builder for a new {@link GameSession}.
 *
 * <p>A session needs a maze, a level, a seed, an id, a random source and an enemy count. Some are
 * required, some have defaults, and tests want to override others. The builder collects them one
 * readable call at a time and checks everything in {@link #build()}:
 *
 * <pre>{@code
 * GameSession session = new GameSessionBuilder(enemyFactory)
 *         .maze(maze).level(level).seed(42L).build();
 * }</pre>
 *
 * <table>
 *   <caption>The parts and their defaults</caption>
 *   <tr><th>Part</th><th>Required</th><th>Default</th></tr>
 *   <tr><td>maze</td><td>yes</td><td>none, {@code build()} throws</td></tr>
 *   <tr><td>level</td><td>yes</td><td>none, {@code build()} throws</td></tr>
 *   <tr><td>seed</td><td>no</td><td>{@code System.nanoTime()}; the facade normally passes one so the game can be restarted</td></tr>
 *   <tr><td>gameId</td><td>no</td><td>a random UUID</td></tr>
 *   <tr><td>randomSource</td><td>no</td><td>a {@link SeededRandomSource} built from the seed</td></tr>
 *   <tr><td>enemyCount</td><td>no</td><td>the level's own enemy count</td></tr>
 * </table>
 *
 * <p>Gem probability and the gem limit are not part of the session. They belong to the gem
 * spawner.
 *
 * <p>Owner: B.
 */
public class GameSessionBuilder {

    private final EnemyFactory enemyFactory;

    private Maze maze;
    private LevelDefinition level;
    private Long seed;
    private String gameId;
    private RandomSource randomSource;
    private Integer enemyCount;

    /**
     * Creates a builder. The factory is the only way enemies are created, so the builder never
     * places an enemy itself.
     *
     * @param enemyFactory creates the enemies of the new game, never null
     * @throws NullPointerException if {@code enemyFactory} is null
     */
    public GameSessionBuilder(EnemyFactory enemyFactory) {
        this.enemyFactory = Objects.requireNonNull(enemyFactory, "enemyFactory");
    }

    /**
     * Sets the maze the game is played on (required).
     *
     * @param maze the maze, never null
     * @return this builder, for chaining
     * @throws NullPointerException if {@code maze} is null
     */
    public GameSessionBuilder maze(Maze maze) {
        this.maze = Objects.requireNonNull(maze, "maze");
        return this;
    }

    /**
     * Sets the level, which decides the enemies' strategy and their default number (required).
     *
     * @param level the level, never null
     * @return this builder, for chaining
     * @throws NullPointerException if {@code level} is null
     */
    public GameSessionBuilder level(LevelDefinition level) {
        this.level = Objects.requireNonNull(level, "level");
        return this;
    }

    /**
     * Sets the seed. The same seed, maze and level always produce the same game, because every
     * random draw goes through the random source built from it.
     *
     * @param seed any value
     * @return this builder, for chaining
     */
    public GameSessionBuilder seed(long seed) {
        this.seed = seed;
        return this;
    }

    /**
     * Sets the game id, for example to keep the same id when a game is restarted.
     *
     * @param gameId a non-blank id
     * @return this builder, for chaining
     * @throws NullPointerException     if {@code gameId} is null
     * @throws IllegalArgumentException if {@code gameId} is blank
     */
    public GameSessionBuilder gameId(String gameId) {
        Objects.requireNonNull(gameId, "gameId");
        if (gameId.isBlank()) {
            throw new IllegalArgumentException("gameId must not be blank");
        }
        this.gameId = gameId;
        return this;
    }

    /**
     * Replaces the random source, for example with a scripted one in a test. The source is used
     * for enemy placement first and stays in the session for later draws. The seed is still
     * recorded in the session, but it no longer drives the draws.
     *
     * @param randomSource the source to use, never null
     * @return this builder, for chaining
     * @throws NullPointerException if {@code randomSource} is null
     */
    public GameSessionBuilder randomSource(RandomSource randomSource) {
        this.randomSource = Objects.requireNonNull(randomSource, "randomSource");
        return this;
    }

    /**
     * Overrides the number of enemies the level asks for.
     *
     * @param enemyCount how many enemies to create; 0 or more
     * @return this builder, for chaining
     * @throws IllegalArgumentException if {@code enemyCount} is negative
     */
    public GameSessionBuilder enemyCount(int enemyCount) {
        if (enemyCount < 0) {
            throw new IllegalArgumentException("enemyCount must not be negative: " + enemyCount);
        }
        this.enemyCount = enemyCount;
        return this;
    }

    /**
     * Checks the parts and creates the session.
     *
     * <p>The order matters, because the same seed must always make the same draws: first the
     * random source is created, then the hero is put on the entrance, then the enemies are drawn
     * from the factory, and only then the session is created.
     *
     * @return a new session on turn 0 with the hero on the entrance
     * @throws IllegalStateException if the maze or the level was never set, or if the maze has
     *         fewer valid spawn cells than enemies (thrown by the enemy factory)
     */
    public GameSession build() {
        if (maze == null) {
            throw new IllegalStateException("A maze is required: call maze(...) before build()");
        }
        if (level == null) {
            throw new IllegalStateException("A level is required: call level(...) before build()");
        }
        long actualSeed = seed != null ? seed : System.nanoTime();
        String actualId = gameId != null ? gameId : UUID.randomUUID().toString();
        RandomSource random = randomSource != null ? randomSource : new SeededRandomSource(actualSeed);
        int count = enemyCount != null ? enemyCount : level.enemyCount();

        Hero hero = new Hero(maze.entrance());
        List<Enemy> enemies = enemyFactory.create(maze, level, count, random);
        return new GameSession(actualId, maze, hero, enemies, random, actualSeed, level.id());
    }
}