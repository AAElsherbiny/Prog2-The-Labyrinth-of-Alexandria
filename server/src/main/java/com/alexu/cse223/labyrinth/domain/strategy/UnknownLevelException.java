package com.alexu.cse223.labyrinth.domain.strategy;

/**
 * Thrown by {@link LevelRegistry} when asked for a level id that no registered
 * {@link LevelDefinition} has. The REST layer maps it to HTTP 400.
 *
 * <p>Owner: C (class), thrown by D's registry.
 */
public class UnknownLevelException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    /**
     * Creates the exception for an unknown level id.
     *
     * @param levelId the id the client asked for, for example {@code "SUPERHARD"}
     */
    public UnknownLevelException(String levelId) {
        super("No level with id " + levelId);
    }
}
