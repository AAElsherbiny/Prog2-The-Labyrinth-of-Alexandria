package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.List;

/**
 * Looks up a {@link LevelDefinition} by its id.
 *
 * <p>The registry receives every level through its constructor. With Spring, a
 * {@code List<LevelDefinition>} parameter is filled with every level bean, so a new level class
 * annotated {@code @Component} is registered without touching this class.
 *
 * <p>Owner: D. Day-1 stub: the bodies are filled in during the week.
 */
public class LevelRegistry {

    /**
     * Builds the registry from the given levels.
     *
     * @param levels every available level
     * @throws IllegalStateException if two levels share the same id (case-insensitive)
     */
    public LevelRegistry(List<LevelDefinition> levels) {
        throw new UnsupportedOperationException("TODO D: LevelRegistry constructor");
    }

    /**
     * Returns the level with the given id.
     *
     * @param id the level id, compared case-insensitively ({@code "hard"} finds {@code "HARD"})
     * @return the matching level, never null
     * @throws UnknownLevelException if no level has this id
     */
    public LevelDefinition get(String id) {
        throw new UnsupportedOperationException("TODO D: LevelRegistry.get");
    }

    /**
     * Returns the ids of all registered levels, in registration order.
     *
     * @return an unmodifiable list of level ids
     */
    public List<String> ids() {
        throw new UnsupportedOperationException("TODO D: LevelRegistry.ids");
    }
}
