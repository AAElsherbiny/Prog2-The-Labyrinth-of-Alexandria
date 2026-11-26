package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Thrown when the hero tries to move into a WALL cell or off the grid.
 *
 * <p>An illegal move consumes no turn and publishes no event (decision R15): the game state is
 * exactly as it was before the call. The REST layer maps this exception to HTTP 400.
 *
 * <p>It extends {@link IllegalArgumentException} so that Milestone 1 tests expecting that type
 * keep passing.
 *
 * <p>Owner: C.
 */
public class IllegalMoveException extends IllegalArgumentException {

    private static final long serialVersionUID = 1L;

    /**
     * Creates the exception for a rejected target cell.
     *
     * @param target the cell the hero tried to enter; may lie outside the maze
     */
    public IllegalMoveException(Position target) {
        super("Illegal move to " + target + ": wall or outside the maze");
    }
}
