package com.alexu.cse223.labyrinth.domain.creation;

import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Component;

/**
 * The only place in the production code where enemies are created.
 *
 * <p>Positions come from {@link EnemyPlacer}; each enemy gets its own strategy from
 * {@link LevelDefinition#newStrategy()}. Keeping creation here means a new kind of enemy changes
 * one class.
 */
@Component
public class EnemyFactory {

    private final EnemyPlacer placer;

    /**
     * Creates a factory that places enemies with the given placer.
     *
     * @param placer chooses valid spawn cells; must not be null
     * @throws NullPointerException if {@code placer} is null
     */
    public EnemyFactory(EnemyPlacer placer) {
        this.placer = Objects.requireNonNull(placer, "placer");
    }

    /**
     * Creates the enemies for a new game.
     *
     * <p>Draws from {@code random} only through the placer, so the same seed always gives the
     * same enemies in the same order. {@code count} is taken as given and not read from the
     * level, so the caller may override a level's default enemy count.
     *
     * @param maze   the maze the game is played on
     * @param level  the level, which supplies each enemy's strategy
     * @param count  how many enemies to create; not negative
     * @param random the game's random source
     * @return a new list of {@code count} enemies on distinct FLOOR cells
     * @throws NullPointerException     if {@code maze}, {@code level} or {@code random} is null
     * @throws IllegalArgumentException if {@code count} is negative
     * @throws IllegalStateException    if the maze has fewer valid spawn cells than {@code count}
     */
    public List<Enemy> create(Maze maze, LevelDefinition level, int count, RandomSource random) {
        Objects.requireNonNull(level, "level");
        List<Position> spots = placer.place(maze, count, random);
        List<Enemy> enemies = new ArrayList<>(spots.size());
        for (Position spot : spots) {
            enemies.add(new Enemy(spot, level.newStrategy()));
        }
        return enemies;
    }
}