package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Decides what the player may see of each cell (fog-of-war, decisions F1 to F7). Used only when
 * building DTOs; the engine's rules ignore it.
 *
 * <p>The vision area is a square around the hero: a cell is within sight when both its horizontal
 * and its vertical distance to the hero are at most the radius. It does not matter whether a wall
 * stands in between.
 *
 * <p>Owner: B.
 */
public class VisibilityPolicy {

    private final int radius;

    /**
     * Creates a policy with the given vision radius.
     *
     * @param radius how many cells the hero sees in each direction (a square); not negative.
     *               With 0 the hero sees only her own cell.
     * @throws IllegalArgumentException if {@code radius} is negative
     */
    public VisibilityPolicy(int radius) {
        if (radius < 0) {
            throw new IllegalArgumentException("radius must not be negative: " + radius);
        }
        this.radius = radius;
    }

    /**
     * Returns the vision radius of this policy.
     *
     * @return the radius, 0 or more
     */
    public int radius() {
        return radius;
    }

    /**
     * Returns the visibility of one cell in one game.
     *
     * <p>A cell inside the vision square is VISIBLE even if it is not in the explored set yet. A
     * cell outside it is EXPLORED when the session has recorded it in its explored set, and HIDDEN
     * otherwise. The cell is not checked against the maze: a position off the grid is simply
     * HIDDEN.
     *
     * @param session the game, whose hero position and explored set are read; never null
     * @param cell    the cell to classify; never null
     * @return VISIBLE within the radius, EXPLORED if seen before, otherwise HIDDEN
     * @throws NullPointerException if {@code session} or {@code cell} is null
     */
    public CellVisibility visibilityOf(GameSession session, Position cell) {
        Position hero = session.getHero().position();
        boolean inSight = Math.abs(cell.x() - hero.x()) <= radius
                && Math.abs(cell.y() - hero.y()) <= radius;
        if (inSight) {
            return CellVisibility.VISIBLE;
        }
        return session.getExplored().contains(cell) ? CellVisibility.EXPLORED : CellVisibility.HIDDEN;
    }
}