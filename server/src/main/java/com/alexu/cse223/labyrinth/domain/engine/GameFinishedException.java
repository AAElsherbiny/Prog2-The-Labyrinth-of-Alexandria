package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;

/**
 * Thrown when a move is requested on a game that has already ended as WON or LOST.
 *
 * <p>A finished game accepts no further moves (spec 2.2). The REST layer maps this exception to
 * HTTP 409 Conflict: the request itself is well formed, but the game's state forbids it.
 *
 * <p>It extends {@link IllegalStateException} so that Milestone 1 tests expecting that type keep
 * passing.
 *
 * <p>Owner: C.
 */
public class GameFinishedException extends IllegalStateException {

    private static final long serialVersionUID = 1L;

    /**
     * Creates the exception for a game that has already ended.
     *
     * @param gameId  id of the finished game
     * @param outcome how the game ended; never null for a finished game
     */
    public GameFinishedException(String gameId, GameOutcome outcome) {
        super("Game " + gameId + " is already " + outcome);
    }
}
