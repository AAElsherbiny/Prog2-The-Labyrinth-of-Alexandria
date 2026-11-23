package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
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
        assertNotNull(session.getRandomSource());

        assertEquals(0, session.getTurnCount());
        assertEquals(0, session.getGemsCollected());
        assertNull(session.getOutcome());
        assertNotNull(session.getStartedAt());
        assertNull(session.getEndedAt());
        assertTrue(session.getGems().isEmpty());
        assertTrue(session.getExplored().isEmpty());
    }

    @Test
    void overloadedConstructorUsesInjectedRandomSource() {
        RandomSource customRandom = Mockito.mock(RandomSource.class);
        GameSession customSession = new GameSession(
                "game-2", maze, hero, List.of(), customRandom, 99L, "HARD");

        assertSame(customRandom, customSession.getRandomSource());
        assertEquals(99L, customSession.getSeed());
    }

    @Test
    void constructorRejectsNullArguments() {
        RandomSource rng = Mockito.mock(RandomSource.class);
        assertThrows(NullPointerException.class,
                () -> new GameSession(null, maze, hero, List.of(), rng, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", null, hero, List.of(), rng, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, null, List.of(), rng, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, hero, null, rng, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, hero, List.of(), null, 1L, "EASY"));
        assertThrows(NullPointerException.class,
                () -> new GameSession("id", maze, hero, List.of(), rng, 1L, null));
    }

    @Test
    void incrementsTurnCountAndGemsCollected() {
        session.incrementTurnCount();
        session.incrementTurnCount();
        session.incrementGemsCollected();

        assertEquals(2, session.getTurnCount());
        assertEquals(1, session.getGemsCollected());
    }

    @Test
    void setOutcomeUpdatesOutcomeAndRecordsEndedAtOnce() {
        session.setOutcome(GameOutcome.WON);
        assertEquals(GameOutcome.WON, session.getOutcome());
        Instant firstEndedAt = session.getEndedAt();
        assertNotNull(firstEndedAt);

        session.setOutcome(GameOutcome.LOST);
        assertEquals(GameOutcome.WON, session.getOutcome());
        assertEquals(firstEndedAt, session.getEndedAt());
    }

    @Test
    void ignoresNullOutcome() {
        session.setOutcome(null);
        assertNull(session.getOutcome());
        assertNull(session.getEndedAt());
    }

    @Test
    void tracksGemsAndExploredPositions() {
        Position gemPos = new Position(1, 2);
        Position exploredPos = new Position(3, 4);

        session.getGems().add(gemPos);
        session.getExplored().add(exploredPos);

        assertTrue(session.getGems().contains(gemPos));
        assertTrue(session.getExplored().contains(exploredPos));
    }
}