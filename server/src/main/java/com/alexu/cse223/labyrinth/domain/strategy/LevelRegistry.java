package com.alexu.cse223.labyrinth.domain.strategy;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.springframework.stereotype.Component;

/**
 * Looks up a {@link LevelDefinition} by its id.
 *
 * <p>The registry receives every level through its constructor. With Spring, a
 * {@code List<LevelDefinition>} parameter is filled with every level bean, so a new level class
 * annotated {@code @Component} is registered without touching this class.
 */
@Component
public class LevelRegistry {

    private final Map<String, LevelDefinition> byId = new LinkedHashMap<>();

    /**
     * Builds the registry from the given levels.
     *
     * @param levels every available level, never null
     * @throws IllegalStateException if two levels share the same id (case-insensitive)
     * @throws NullPointerException  if {@code levels} is null
     */
    public LevelRegistry(List<LevelDefinition> levels) {
        Objects.requireNonNull(levels, "levels");
        for (LevelDefinition level : levels) {
            if (byId.putIfAbsent(normalise(level.id()), level) != null) {
                throw new IllegalStateException("Duplicate level id: " + level.id());
            }
        }
    }

    /**
     * Returns the level with the given id.
     *
     * @param id the level id, compared case-insensitively ({@code "hard"} finds {@code "HARD"})
     * @return the matching level, never null
     * @throws UnknownLevelException if {@code id} is null or no level has this id
     */
    public LevelDefinition get(String id) {
        LevelDefinition level = id == null ? null : byId.get(normalise(id));
        if (level == null) {
            throw new UnknownLevelException(id);
        }
        return level;
    }

    /**
     * Returns the ids of all registered levels, in registration order.
     *
     * @return an unmodifiable list of level ids, upper-case
     */
    public List<String> ids() {
        return List.copyOf(byId.keySet());
    }

    private static String normalise(String id) {
        return id.toUpperCase(Locale.ROOT);
    }
}