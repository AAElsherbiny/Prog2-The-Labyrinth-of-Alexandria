package com.alexu.cse223.labyrinth.facade;

/**
 * Thrown by the facade when no live game exists with the requested id, either because it was
 * never created or because it was deleted. The REST layer maps it to HTTP 404.
 *
 * <p>Owner: C.
 */
public class GameNotFoundException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    /**
     * Creates the exception for an unknown game id.
     *
     * @param gameId the id that was looked up and not found
     */
    public GameNotFoundException(String gameId) {
        super("No game with id " + gameId);
    }
}
