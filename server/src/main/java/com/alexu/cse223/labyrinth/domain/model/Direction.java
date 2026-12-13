package com.alexu.cse223.labyrinth.domain.model;

/**
 * A one-cell move. Screen coordinates: x grows to the right, y grows downward,
 * and (0,0) is the top-left cell, so UP means y-1.
 */
public enum Direction {
    /** One row up (y - 1). */
    UP(0, -1),
    /** One row down (y + 1). */
    DOWN(0, 1),
    /** One column left (x - 1). */
    LEFT(-1, 0),
    /** One column right (x + 1). */
    RIGHT(1, 0);

    private final int dx;
    private final int dy;

    Direction(int dx, int dy) {
        this.dx = dx;
        this.dy = dy;
    }

    /**
     * Returns the horizontal part of the step.
     *
     * @return the change in x for one step in this direction (-1, 0 or 1)
     */
    public int dx() { return dx; }

    /**
     * Returns the vertical part of the step.
     *
     * @return the change in y for one step in this direction (-1, 0 or 1)
     */
    public int dy() { return dy; }
}