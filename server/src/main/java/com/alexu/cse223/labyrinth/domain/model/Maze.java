package com.alexu.cse223.labyrinth.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/** Immutable terrain only. Gems and enemies live in GameSession, not here. */
public class Maze {
    private final CellType[][] grid; // indexed grid[y][x]
    private final Map<Position, Position> loopholePairs;

    /**
     * Creates a maze from a grid of terrain and its loophole pairs. Both are copied, so later
     * changes to the arguments do not affect the maze.
     *
     * @param grid rows of cells, indexed grid[y][x]; must be non-empty and rectangular
     * @param loopholePairs maps each loophole to its partner; must contain both directions (A to B and B to A)
     * @throws IllegalArgumentException if the grid is empty or its rows differ in length
     * @throws NullPointerException if an argument is null
     */
    public Maze(CellType[][] grid, Map<Position, Position> loopholePairs) {
        Objects.requireNonNull(grid);
        Objects.requireNonNull(loopholePairs);
        if (grid.length == 0 || grid[0].length == 0) {
            throw new IllegalArgumentException("Maze must not be empty");
        }
        this.grid = new CellType[grid.length][];
        for (int y = 0; y < grid.length; y++) {
            if (grid[y].length != grid[0].length) {
                throw new IllegalArgumentException("Row " + y + " has a different length");
            }
            this.grid[y] = grid[y].clone();
        }
        this.loopholePairs = Map.copyOf(loopholePairs);
    }

    /**
     * Returns the number of columns.
     *
     * @return number of columns
     */
    public int width() { return grid[0].length; }

    /**
     * Returns the number of rows.
     *
     * @return number of rows
     */
    public int height() { return grid.length; }

    /**
     * Tells whether a position lies on the grid.
     *
     * @return true if the position lies on the grid
     * @param p the position to test; it may lie outside the grid
     */
    public boolean isInside(Position p) {
        return p.x() >= 0 && p.y() >= 0 && p.x() < width() && p.y() < height();
    }

    /**
     * Returns the terrain of one cell.
     *
     * @param p a position on the grid
     * @return the terrain at p
     * @throws IllegalArgumentException if p is outside the grid
     */
    public CellType cellAt(Position p) {
        if (!isInside(p)) throw new IllegalArgumentException("Outside maze: " + p);
        return grid[p.y()][p.x()];
    }

    /**
     * Tells whether the hero may step on a cell.
     *
     * @return true if the hero may step on p: inside the grid and not a WALL (wells and loopholes count as walkable)
     * @param p the position to test; it may lie outside the grid
     */
    public boolean isWalkable(Position p) {
        return isInside(p) && cellAt(p) != CellType.WALL;
    }

    /**
     * Tells whether an enemy may stand on a cell; this is the single source of that rule.
     *
     * @return true if an enemy may stand on p: inside the grid and a plain FLOOR cell
     * @param p the position to test; it may lie outside the grid
     */
    public boolean isEnemyWalkable(Position p) {
        return isInside(p) && cellAt(p) == CellType.FLOOR;
    }

    /**
     * Returns the cell where the hero starts and returns to after losing a life.
     *
     * @return the single ENTRANCE cell
     * @throws IllegalStateException if the maze has none (the loader rejects such mazes)
     */
    public Position entrance() {
        List<Position> found = positionsOf(CellType.ENTRANCE);
        if (found.isEmpty()) throw new IllegalStateException("Maze has no entrance");
        return found.get(0);
    }

    /**
     * Returns the cells that win the game.
     *
     * @return all EXIT cells in row-major order; never empty for a validated maze
     */
    public List<Position> exits() { return positionsOf(CellType.EXIT); }

    /**
     * Returns where a hero entering a loophole comes out.
     *
     * @return the paired loophole, or empty if p is not a loophole
     * @param p the cell to look up
     */
    public Optional<Position> loopholePartner(Position p) {
        return Optional.ofNullable(loopholePairs.get(p));
    }

    /**
     * Finds every cell of one terrain type.
     *
     * @return every position of the given terrain, scanned row by row (top-left first)
     * @param type the terrain to look for
     */
    public List<Position> positionsOf(CellType type) {
        List<Position> result = new ArrayList<>();
        for (int y = 0; y < height(); y++) {
            for (int x = 0; x < width(); x++) {
                if (grid[y][x] == type) result.add(new Position(x, y));
            }
        }
        return result;
    }
}