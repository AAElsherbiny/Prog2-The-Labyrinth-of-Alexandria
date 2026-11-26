package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Decides what the player may see of each cell (fog-of-war, decisions F1 to F7). Used only when
 * building DTOs; the engine's rules ignore it.
 *
 * <p>Owner: B. Day-1 stub: the bodies are filled in during the week.
 */
public class VisibilityPolicy {

    /**
     * Creates a policy with the given vision radius.
     *
     * @param radius how many cells the hero sees in each direction (a square); not negative
     */
    public VisibilityPolicy(int radius) {
        throw new UnsupportedOperationException("TODO B: VisibilityPolicy constructor");
    }

    /**
     * Returns the visibility of one cell in one game.
     *
     * @param session the game, whose hero position and explored set are read
     * @param cell    a cell inside the maze
     * @return VISIBLE within the radius, EXPLORED if seen before, otherwise HIDDEN
     */
    public CellVisibility visibilityOf(GameSession session, Position cell) {
        throw new UnsupportedOperationException("TODO B: visibilityOf");
    }
}
