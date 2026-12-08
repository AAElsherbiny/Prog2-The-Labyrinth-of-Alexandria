package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Decides what the player may see of each cell (fog-of-war, decisions F1 to F7). Used only when
 * building DTOs; the engine's rules ignore it.
 *
 * <p>The vision area is a circle around the hero (see {@link #isWithinSight}). It does not matter
 * whether a wall stands in between.
 *
 * <p>Owner: B.
 */
public class VisibilityPolicy {

    private final int radius;

    /**
     * Creates a policy with the given vision radius.
     *
     * @param radius how many cells the hero sees in each straight direction; not negative.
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
     * <p>A cell inside the vision circle is VISIBLE even if it is not in the explored set yet. A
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
        if (isWithinSight(session.getHero().position(), cell, radius)) {
            return CellVisibility.VISIBLE;
        }
        return session.getExplored().contains(cell) ? CellVisibility.EXPLORED : CellVisibility.HIDDEN;
    }

    /**
     * Tells whether a cell lies inside the hero's lantern light: a circle of the
     * given radius around the centre cell, measured between cell centres
     * ({@code dx² + dy² <= radius²}). Walls do not block the light (V1).
     *
     * <p>With radius 3 this lights 29 cells: every cell with
     * {@code |dx| + |dy| <= 3}, plus the four diagonals {@code (±2, ±2)}.
     * Integers only, so there is no floating-point rounding at the edge.
     *
     * @param centre the hero's cell; must not be null
     * @param cell   the cell to test; must not be null
     * @param radius the vision radius in cells; must not be negative
     * @return true if {@code cell} is within {@code radius} of {@code centre}
     * @throws IllegalArgumentException if {@code radius} is negative
     * @throws NullPointerException     if {@code centre} or {@code cell} is null
     */
    public static boolean isWithinSight(Position centre, Position cell, int radius) {
        if (radius < 0) {
            throw new IllegalArgumentException("radius must not be negative: " + radius);
        }
        int dx = cell.x() - centre.x();
        int dy = cell.y() - centre.y();
        return dx * dx + dy * dy <= radius * radius;
    }
}