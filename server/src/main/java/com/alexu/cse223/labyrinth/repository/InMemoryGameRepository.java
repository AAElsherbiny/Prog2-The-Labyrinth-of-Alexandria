package com.alexu.cse223.labyrinth.repository;

import java.util.Optional;
import org.springframework.stereotype.Repository;

/**
 * The Spring-managed {@link GameRepository}. It keeps nothing itself: every call goes to the
 * {@link GameRegistry} Singleton. The facade depends only on the interface, so its tests can use
 * a mock instead.
 */
@Repository
public class InMemoryGameRepository implements GameRepository {

    /** The single registry that really holds the games. */
    private final GameRegistry registry = GameRegistry.getInstance();

    /**
     * Creates the repository. Spring calls this once at start-up.
     */
    public InMemoryGameRepository() {
        // the registry field above is all the set-up needed
    }

    @Override
    public void save(LiveGame game) {
        registry.put(game);
    }

    @Override
    public Optional<LiveGame> find(String gameId) {
        return registry.get(gameId);
    }

    @Override
    public void delete(String gameId) {
        registry.remove(gameId);
    }
}