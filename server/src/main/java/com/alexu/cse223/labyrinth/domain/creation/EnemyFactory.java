package com.alexu.cse223.labyrinth.domain.creation;

import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import java.util.List;

/**
 * The only place in the production code where enemies are created.
 *
 * <p>Positions come from {@link EnemyPlacer}; each enemy gets its own strategy from
 * {@link LevelDefinition#newStrategy()}. Keeping creation here means a new kind of enemy changes
 * one class.
 *
 * <p>Owner: D. Day-1 stub: the body is filled in during the week.
 */
public class EnemyFactory {

    /**
     * Creates a factory that places enemies with the given placer.
     *
     * @param placer chooses valid spawn cells; must not be null
     */
    public EnemyFactory(EnemyPlacer placer) {
        throw new UnsupportedOperationException("TODO D: EnemyFactory constructor");
    }

    /**
     * Creates the enemies for a new game.
     *
     * <p>Draws from {@code random} only through the placer, so the same seed always gives the
     * same enemies in the same order.
     *
     * @param maze   the maze the game is played on
     * @param level  the level, which supplies each enemy's strategy
     * @param count  how many enemies to create; not negative
     * @param random the game's random source
     * @return a new list of {@code count} enemies on distinct FLOOR cells
     * @throws IllegalStateException if the maze has fewer valid spawn cells than {@code count}
     */
    public List<Enemy> create(Maze maze, LevelDefinition level, int count, RandomSource random) {
        throw new UnsupportedOperationException("TODO D: EnemyFactory.create");
    }
}
