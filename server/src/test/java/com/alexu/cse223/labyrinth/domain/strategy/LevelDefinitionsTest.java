package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.*;

import com.alexu.cse223.labyrinth.config.GameSettings;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import org.junit.jupiter.api.Test;

class LevelDefinitionsTest {

    @Test
    void easyUsesRandomWalkAndTwoEnemies() {
        LevelDefinition level = new EasyLevel();
        assertEquals("EASY", level.id());
        assertEquals(2, level.enemyCount());
        assertInstanceOf(RandomWalkStrategy.class, level.newStrategy());
    }

    @Test
    void mediumUsesGreedyChaseAndThreeEnemies() {
        LevelDefinition level = new MediumLevel(new GameSettings(0.15, 3, 5, 5, 3));
        assertEquals("MEDIUM", level.id());
        assertEquals(3, level.enemyCount());
        assertInstanceOf(GreedyChaseStrategy.class, level.newStrategy());
    }

    @Test
    void hardUsesShortestPathAndFourEnemies() {
        LevelDefinition level = new HardLevel(new BfsPathFinder());
        assertEquals("HARD", level.id());
        assertEquals(4, level.enemyCount());
        assertInstanceOf(ShortestPathChaseStrategy.class, level.newStrategy());
    }

    @Test
    void everyCallGivesAFreshStrategy() {
        LevelDefinition level = new EasyLevel();
        assertNotSame(level.newStrategy(), level.newStrategy());
    }

    @Test
    void nullDependenciesAreRejected() {
        assertThrows(NullPointerException.class, () -> new MediumLevel(null));
        assertThrows(NullPointerException.class, () -> new HardLevel(null));
    }
}