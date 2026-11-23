package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Chooses the starting cells of the enemies when a game is created.
 *
 * <p>A cell is a valid spawn cell only if all of these hold:
 * <ul>
 *   <li>enemies may stand on it ({@link Maze#isEnemyWalkable}), which rules out
 *       walls, wells, loopholes, the entrance and the exits;</li>
 *   <li>it is at least {@code minDistanceFromEntrance} steps (Manhattan) away
 *       from the entrance, so the hero is not attacked on turn one;</li>
 *   <li>at least one neighbouring cell is enemy-walkable, so the enemy is not
 *       boxed in from the start;</li>
 *   <li>it is connected to the entrance through enemy-walkable cells, so the
 *       enemy is in the part of the maze the hero actually plays in and not in
 *       an isolated pocket.</li>
 * </ul>
 *
 * <p>The choice is random but goes through the injected {@link RandomSource},
 * so the same seed always places enemies on the same cells. Exactly one number
 * is drawn per enemy placed.
 */
public class EnemyPlacer {

    private final PathFinder pathFinder;
    private final int minDistanceFromEntrance;

    /**
     * Creates a placer.
     *
     * @param pathFinder              the shared path search, used to test connection
     *                                to the entrance, never null
     * @param minDistanceFromEntrance the smallest allowed Manhattan distance between
     *                                an enemy's start cell and the entrance, 0 or more
     * @throws NullPointerException     if {@code pathFinder} is null
     * @throws IllegalArgumentException if {@code minDistanceFromEntrance} is negative
     */
    public EnemyPlacer(PathFinder pathFinder, int minDistanceFromEntrance) {
        if (minDistanceFromEntrance < 0) {
            throw new IllegalArgumentException(
                    "minDistanceFromEntrance must not be negative: " + minDistanceFromEntrance);
        }
        this.pathFinder = Objects.requireNonNull(pathFinder, "pathFinder");
        this.minDistanceFromEntrance = minDistanceFromEntrance;
    }

    /**
     * Picks distinct starting cells for the enemies.
     *
     * <p>Valid cells are collected in row-major order and then drawn one by one,
     * so the result depends only on the maze and the random source.
     *
     * @param maze   the maze to place enemies in, never null
     * @param count  how many enemies to place, 0 or more
     * @param random the only source of randomness, never null
     * @return {@code count} different positions in the order they were drawn;
     *         empty if {@code count} is 0
     * @throws NullPointerException     if {@code maze} or {@code random} is null
     * @throws IllegalArgumentException if {@code count} is negative
     * @throws IllegalStateException    if the maze has fewer valid spawn cells than
     *                                  {@code count}; no enemy is placed on an invalid cell
     */
    public List<Position> place(Maze maze, int count, RandomSource random) {
        Objects.requireNonNull(maze, "maze");
        Objects.requireNonNull(random, "random");
        if (count < 0) {
            throw new IllegalArgumentException("count must not be negative: " + count);
        }

        Position entrance = maze.entrance();
        List<Position> candidates = new ArrayList<>();
        for (Position cell : maze.positionsOf(CellType.FLOOR)) {
            if (isValidSpawn(maze, entrance, cell)) {
                candidates.add(cell);
            }
        }
        if (candidates.size() < count) {
            throw new IllegalStateException("Maze has only " + candidates.size()
                    + " valid enemy spawn cells but " + count + " enemies were requested");
        }

        List<Position> placed = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            int index = random.nextInt(candidates.size());
            placed.add(candidates.remove(index));
        }
        return placed;
    }

    private boolean isValidSpawn(Maze maze, Position entrance, Position cell) {
        return cell.manhattanDistance(entrance) >= minDistanceFromEntrance
                && hasEnemyWalkableNeighbour(maze, cell)
                && pathFinder.findPath(entrance, cell, maze::isEnemyWalkable).isPresent();
    }

    private static boolean hasEnemyWalkableNeighbour(Maze maze, Position cell) {
        for (Direction direction : Direction.values()) {
            if (maze.isEnemyWalkable(cell.move(direction))) {
                return true;
            }
        }
        return false;
    }
}