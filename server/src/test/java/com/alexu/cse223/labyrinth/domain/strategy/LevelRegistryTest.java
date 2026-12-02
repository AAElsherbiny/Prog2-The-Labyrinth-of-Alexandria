package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.*;

import com.alexu.cse223.labyrinth.config.GameSettings;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import java.util.List;
import org.junit.jupiter.api.Test;

class LevelRegistryTest {

    private final EasyLevel easy = new EasyLevel();
    private final MediumLevel medium = new MediumLevel(new GameSettings(0.15, 3, 5, 5, 3));
    private final HardLevel hard = new HardLevel(new BfsPathFinder());
    private final LevelRegistry registry = new LevelRegistry(List.of(easy, medium, hard));

    @Test
    void findsEachLevelById() {
        assertSame(easy, registry.get("EASY"));
        assertSame(medium, registry.get("MEDIUM"));
        assertSame(hard, registry.get("HARD"));
    }

    @Test
    void lookupIsCaseInsensitive() {
        assertSame(hard, registry.get("hard"));
        assertSame(medium, registry.get("MeDiUm"));
    }

    @Test
    void unknownIdThrows() {
        assertThrows(UnknownLevelException.class, () -> registry.get("SUPERHARD"));
    }

    @Test
    void nullIdThrowsUnknownLevel() {
        assertThrows(UnknownLevelException.class, () -> registry.get(null));
    }

    @Test
    void duplicateIdsAreRejectedCaseInsensitively() {
        LevelDefinition lower = new EasyLevel() {
            @Override public String id() { return "easy"; }
        };
        assertThrows(IllegalStateException.class,
                () -> new LevelRegistry(List.of(easy, lower)));
    }

    @Test
    void idsKeepRegistrationOrderAndAreUnmodifiable() {
        assertEquals(List.of("EASY", "MEDIUM", "HARD"), registry.ids());
        assertThrows(UnsupportedOperationException.class, () -> registry.ids().add("X"));
    }

    @Test
    void newLevelNeedsNoChangeToRegistry() {
        LevelDefinition nightmare = new HardLevel(new BfsPathFinder()) {
            @Override public String id() { return "NIGHTMARE"; }
            @Override public int enemyCount() { return 6; }
        };
        LevelRegistry r = new LevelRegistry(List.of(easy, nightmare));
        assertEquals(6, r.get("nightmare").enemyCount());
    }
}