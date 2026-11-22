package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class GameSessionTest {

    private Maze maze;
    private Hero hero;
    private Enemy enemy;
    private GameSession session;

    @BeforeEach
    void setUp() {
        maze = Mockito.mock(Maze.class);
        hero = Mockito.mock(Hero.class);
        enemy = Mockito.mock(Enemy.class);
        session = new GameSession("game-1", maze, hero, List.of(enemy), 42L, "EASY");
    }

    @Test
    void initializesWithExpectedDefaults() {
        assertEquals("game-1", session.getGameId());
        assertSame(maze, session.getMaze());
        assertSame(hero, session.getHero());
        assertEquals(List.of(enemy), session.getEnemies());
        assertEquals(42L, session.getSeed());
        assertEquals("EASY", session.getLevel());

        assertEquals(0, session.getTurnCount());
        assertNotNull(session.getStartedAt());
        assertNull(session.getOutcome());
        assertNull(session.getEndedAt());
        assertTrue(session.getGems().isEmpty());
        assertTrue(session.getExplored().isEmpty());
    }

    @Test
    void constructorRejectsNullArguments() {
        assertThrows(NullPointerException.class,
                () -> new GameSession(null, maze, hero, List.of(), 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", null, hero, List.of(), 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, null, List.of(), 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, hero, null, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, hero, List.of(), 1L, null));
    }

    @Test
    void incrementTurnCountIncreasesByOneEachTime() {
        session.incrementTurnCount();
        assertEquals(1, session.getTurnCount());

        session.incrementTurnCount();
        assertEquals(2, session.getTurnCount());
    }

    @Test
    void setOutcomeUpdatesStatusAndRecordsEndedAtOnce() {
        session.setOutcome(GameOutcome.WON);
        assertEquals(GameOutcome.WON, session.getOutcome());
        Instant firstEndTime = session.getEndedAt();
        assertNotNull(firstEndTime);

        // Calling setOutcome again should preserve the original end timestamp
        session.setOutcome(GameOutcome.LOST);
        assertEquals(firstEndTime, session.getEndedAt());
    }

    @Test
    void collectionsCanTrackGemsAndExploredPositions() {
        Position p1 = new Position(1, 2);
        Position p2 = new Position(3, 4);

        session.getGems().add(p1);
        session.getExplored().add(p2);

        assertTrue(session.getGems().contains(p1));
        assertTrue(session.getExplored().contains(p2));
    }
}