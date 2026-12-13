package com.alexu.cse223.labyrinth.repository;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The one place where all live games are kept (Singleton pattern).
 *
 * <p>There can be only one registry per JVM: the constructor is private and the only way to get
 * the object is {@link #getInstance()}. The holder idiom makes this thread-safe without
 * {@code synchronized}, and the {@link ConcurrentHashMap} lets several HTTP requests use the
 * registry at the same time.
 */
public final class GameRegistry {

    /** Live games by id: game id -> live game */
    private final Map<String, LiveGame> games = new ConcurrentHashMap<>(); //concurrentHashMap is thread-safe, so several HTTP requests can use the registry at the same time

    /** Private: nobody outside this class can call {@code new GameRegistry()}. */
    private GameRegistry() {
    }

    /** Loaded by the JVM(java virtual machine) only on the first call to getInstance(), and exactly once. */
    private static final class Holder {
        private static final GameRegistry INSTANCE = new GameRegistry();
    }

    /**
     * Returns the single registry instance. 
     * The first call loads the class and creates the instance; later calls return the same instance.
     *
     * @return the same instance on every call
     */
    public static GameRegistry getInstance() {
        return Holder.INSTANCE;
    }

    /**
     * Stores a game, replacing any game with the same id.
     *
     * @param game the game to store; must not be null
     */
    public void put(LiveGame game) {
        games.put(game.id(), game);
    }

    /**
     * Looks up a game.
     *
     * @param gameId the id
     * @return the game, or an empty Optional if there is none
     */
    public Optional<LiveGame> get(String gameId) {
        return Optional.ofNullable(games.get(gameId));
    }

    /**
     * Removes a game. Does nothing if there is none with this id when the player leaves/deletes the game.
     *
     * @param gameId the id
     */
    public void remove(String gameId) {
        games.remove(gameId);
    }

    /**
     * Returns how many games are live. used for testing only.
     * @return the number of stored games
     */
    public int size() {
        return games.size();
    }

    /** Empties the registry. Package-private: only for tests in this package. */
    void clear() {
        games.clear();
    }
}