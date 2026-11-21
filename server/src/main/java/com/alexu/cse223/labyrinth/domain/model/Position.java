package com.alexu.cse223.labyrinth.domain.model;

/** An immutable grid coordinate. It may lie outside a maze; use Maze.isInside to check. */
public record Position(int x, int y) {

    /**
     * @param direction the step to take
     * @return the neighbouring position one step away (not bounds-checked)
     */
    public Position move(Direction direction) {
        return new Position(x + direction.dx(), y + direction.dy());
    }

    /**
     * @param other the position to measure to
     * @return |dx| + |dy| between this position and other
     */
    public int manhattanDistance(Position other) {
        return Math.abs(x - other.x) + Math.abs(y - other.y);
    }
}