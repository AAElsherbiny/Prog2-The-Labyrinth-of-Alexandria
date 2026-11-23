package com.alexu.cse223.labyrinth.domain.pathfinding;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;

/**
 * Finds a shortest route between two cells. The single path search of the
 * game: the maze validator uses it to prove that every exit is reachable, and
 * the hard enemy strategy uses it to chase the hero.
 *
 * <p>The finder knows nothing about mazes. The caller passes a predicate that
 * says which cells may be entered, so the hero's rule (everything except
 * walls) and the enemy's rule (no walls, wells or loopholes) share the same
 * search.
 */
public interface PathFinder {

    /**
     * Finds a shortest path, counted in steps, from one cell to another.
     *
     * <p>The start and the goal are exempt from the {@code walkable} test, so
     * an enemy can path to the cell the hero stands on even when another rule
     * would block it. Every cell strictly between them must pass the test.
     * Neighbours are examined in {@link com.alexu.cse223.labyrinth.domain.model.Direction}
     * declaration order, so the same inputs always give the same path.
     *
     * <p>The predicate must return false for every cell outside the grid,
     * otherwise the search never ends. The goal must itself lie on the grid.
     *
     * @param from     the first cell of the path, never null
     * @param to       the last cell of the path, never null
     * @param walkable tells whether a cell may be entered, never null
     * @return the cells from {@code from} to {@code to}, both included, so a
     *         path between equal cells holds exactly that one cell; empty if
     *         no path exists
     * @throws NullPointerException if any argument is null
     */
    Optional<List<Position>> findPath(Position from, Position to, Predicate<Position> walkable);
}