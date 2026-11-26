package com.alexu.cse223.labyrinth.adapter;

/**
 * Thrown by a {@link MazeCatalog} when asked for a maze id it does not contain. The REST layer
 * maps it to HTTP 400, because the client sent a bad {@code mazeId}.
 *
 * <p>Owner: C (class), thrown by B's catalogue.
 */
public class UnknownMazeException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    /**
     * Creates the exception for an unknown maze id.
     *
     * @param mazeId the id the client asked for
     */
    public UnknownMazeException(String mazeId) {
        super("No maze with id " + mazeId);
    }
}
