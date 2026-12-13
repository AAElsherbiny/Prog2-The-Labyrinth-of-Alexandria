package com.alexu.cse223.labyrinth.repository;

import java.util.Optional;

/**
 * Where live games are stored. The implementation keeps them in memory, inside the
 * {@code GameRegistry} Singleton; the facade depends only on this interface, so tests can mock it.
 *
 * <p>Implementations must be safe to call from several request threads at once.
 *
 * <p>Owner: A.
 */
public interface GameRepository {

    /**
     * Stores a game, replacing any game with the same id (used by restart).
     *
     * @param game the game to store; must not be null
     */
    void save(LiveGame game);

    /**
     * Looks up a game by id.
     *
     * @param gameId the id
     * @return the game, or an empty Optional if none exists
     */
    Optional<LiveGame> find(String gameId);

    /**
     * Removes a game. Does nothing if no game has this id.
     *
     * @param gameId the id
     */
    void delete(String gameId);
}
