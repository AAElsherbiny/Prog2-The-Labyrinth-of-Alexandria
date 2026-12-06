package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import java.util.Objects;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Hard level: four enemies that follow a shortest path to the hero every turn.
 */
@Component
@Order(3)
public class HardLevel implements LevelDefinition {

    private final PathFinder pathFinder;

    /**
     * Creates the hard level.
     *
     * @param pathFinder the shared path search handed to every enemy, never null
     * @throws NullPointerException if {@code pathFinder} is null
     */
    public HardLevel(PathFinder pathFinder) {
        this.pathFinder = Objects.requireNonNull(pathFinder, "pathFinder");
    }

    /** {@inheritDoc} */
    @Override
    public String id() {
        return "HARD";
    }

    /** {@inheritDoc} */
    @Override
    public int enemyCount() {
        return 4;
    }

    /** {@inheritDoc} */
    @Override
    public EnemyMovementStrategy newStrategy() {
        return new ShortestPathChaseStrategy(pathFinder);
    }
}