package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Hard level: hunts the hero through the maze along a shortest path,
 * recomputed every turn.
 *
 * <p>The enemy takes the first step of the shortest path to the hero over the
 * cells it may enter. It stays put when no path exists (decision R11 in
 * DECISIONS.md) and when that first step is a cell it may not enter, for
 * example a hero standing on the entrance. It never draws a random number.
 */
public class ShortestPathChaseStrategy implements EnemyMovementStrategy {

    private final PathFinder pathFinder;

    /**
     * Creates a path-following hunter.
     *
     * @param pathFinder the shared path search, never null
     * @throws NullPointerException if {@code pathFinder} is null
     */
    public ShortestPathChaseStrategy(PathFinder pathFinder) {
        this.pathFinder = Objects.requireNonNull(pathFinder, "pathFinder");
    }

    /** {@inheritDoc} */
    @Override
    public Position nextPosition(MoveContext context) {
        Objects.requireNonNull(context, "context");
        Optional<List<Position>> path =
                pathFinder.findPath(context.enemy(), context.hero(), context.canEnter());
        if (path.isEmpty() || path.get().size() < 2) {
            return context.enemy();
        }
        Position step = path.get().get(1);
        return context.canEnter().test(step) ? step : context.enemy();
    }
}