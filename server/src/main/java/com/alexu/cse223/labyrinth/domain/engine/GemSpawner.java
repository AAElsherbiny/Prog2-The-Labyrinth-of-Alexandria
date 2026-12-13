package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * Decides whether a gem appears this turn and where. Each turn a gem appears
 * with probability {@code p}, never while {@code maxGems} gems are already on
 * the board, and only on a free FLOOR cell.
 *
 * <p>A cell is free when it is a FLOOR cell and not in the occupied set the
 * caller passes in (the hero, the enemies and the gems already on the board).
 * ENTRANCE, EXIT, WELL and LOOPHOLE cells are never chosen.
 *
 * <p><b>Draw order.</b> The spawner draws only through the {@link RandomSource}
 * it is given, in a fixed order, so seeded games replay identically:
 * <ol>
 *   <li>If the board already holds {@code maxGems} gems, nothing is drawn.</li>
 *   <li>Otherwise one {@code nextDouble()} is drawn for the probability check,
 *       even when {@code p} is 0 or 1, so the number of draws does not depend
 *       on the configuration.</li>
 *   <li>If that check passes and at least one cell is free, one
 *       {@code nextInt(freeCells)} picks the cell, counted in row-major order
 *       (top row first, left to right).</li>
 * </ol>
 */
public class GemSpawner {

    private final double probability;
    private final int maxGems;

    /**
     * Creates a spawner.
     *
     * @param probability the chance of a gem appearing in one turn, from 0.0 to 1.0
     * @param maxGems     the most gems allowed on the board at once, at least 0
     * @throws IllegalArgumentException if {@code probability} is outside 0.0 to 1.0
     *                                  or {@code maxGems} is negative
     */
    public GemSpawner(double probability, int maxGems) {
        if (Double.isNaN(probability) || probability < 0.0 || probability > 1.0) {
            throw new IllegalArgumentException("probability must be between 0 and 1: " + probability);
        }
        if (maxGems < 0) {
            throw new IllegalArgumentException("maxGems must not be negative: " + maxGems);
        }
        this.probability = probability;
        this.maxGems = maxGems;
    }

    /**
     * Tries to spawn one gem for this turn.
     *
     * @param maze        the terrain, never null
     * @param occupied    cells that are not free: the hero, the enemies and the
     *                    gems on the board, never null
     * @param gemsOnBoard how many gems are on the board now, at least 0
     * @param random      the only source of randomness, never null
     * @return the cell of the new gem, or empty if no gem appears this turn
     * @throws NullPointerException     if any argument is null
     * @throws IllegalArgumentException if {@code gemsOnBoard} is negative
     */
    public Optional<Position> trySpawn(Maze maze, Set<Position> occupied, int gemsOnBoard, RandomSource random) {
        Objects.requireNonNull(maze, "maze");
        Objects.requireNonNull(occupied, "occupied");
        Objects.requireNonNull(random, "random");
        if (gemsOnBoard < 0) {
            throw new IllegalArgumentException("gemsOnBoard must not be negative: " + gemsOnBoard);
        }
        if (gemsOnBoard >= maxGems) {
            return Optional.empty();
        }
        if (random.nextDouble() >= probability) {
            return Optional.empty();
        }
        List<Position> free = new ArrayList<>();
        for (Position cell : maze.positionsOf(CellType.FLOOR)) {
            if (!occupied.contains(cell)) {
                free.add(cell);
            }
        }
        if (free.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(free.get(random.nextInt(free.size())));
    }
}
