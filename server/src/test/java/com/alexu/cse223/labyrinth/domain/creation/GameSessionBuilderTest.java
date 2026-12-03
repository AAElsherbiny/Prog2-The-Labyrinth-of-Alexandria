package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.random.ScriptedRandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import com.alexu.cse223.labyrinth.domain.strategy.RandomWalkStrategy;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class GameSessionBuilderTest {

    private static final Maze MAZE = TestMazes.parse(
            "S.......",
            "........",
            "........",
            ".......E");

    /** A level with fixed values, so the tests do not depend on the real levels. */
    private static final class TestLevel implements LevelDefinition {
        @Override
        public String id() {
            return "HARD";
        }

        @Override
        public int enemyCount() {
            return 4;
        }

        @Override
        public EnemyMovementStrategy newStrategy() {
            return new RandomWalkStrategy();
        }
    }

    private EnemyFactory factory;
    private LevelDefinition level;
    private GameSessionBuilder builder;

    @BeforeEach
    void setUp() {
        factory = mock(EnemyFactory.class);
        when(factory.create(any(), any(), anyInt(), any())).thenReturn(List.of());
        level = new TestLevel();
        builder = new GameSessionBuilder(factory);
    }

    @Test
    void buildFailsWithoutAMaze() {
        builder.level(level);

        IllegalStateException error = assertThrows(IllegalStateException.class, builder::build);

        assertTrue(error.getMessage().contains("maze"));
    }

    @Test
    void buildFailsWithoutALevel() {
        builder.maze(MAZE);

        IllegalStateException error = assertThrows(IllegalStateException.class, builder::build);

        assertTrue(error.getMessage().contains("level"));
    }

    @Test
    void theHeroStartsOnTheEntranceWithThreeLives() {
        GameSession session = builder.maze(MAZE).level(level).seed(1L).build();

        assertEquals(MAZE.entrance(), session.getHero().position());
        assertEquals(Hero.START_LIVES, session.getHero().lives());
        assertEquals(0, session.getTurnCount());
        assertNull(session.getOutcome());
    }

    @Test
    void theSessionRecordsTheLevelIdMazeAndSeed() {
        GameSession session = builder.maze(MAZE).level(level).seed(42L).build();

        assertEquals("HARD", session.getLevel());
        assertSame(MAZE, session.getMaze());
        assertEquals(42L, session.getSeed());
    }

    @Test
    void defaultsAreAppliedWhenPartsAreMissing() {
        GameSession first = builder.maze(MAZE).level(level).build();
        GameSession second = builder.build();

        assertFalse(first.getGameId().isBlank());
        assertNotEquals(first.getGameId(), second.getGameId());
        assertNotNull(first.getRandomSource());
        verify(factory, times(2)).create(eq(MAZE), eq(level), eq(4), any());
    }

    @Test
    void anExplicitGameIdIsKept() {
        GameSession session = builder.maze(MAZE).level(level).gameId("abc123").build();

        assertEquals("abc123", session.getGameId());
    }

    @Test
    void anExplicitEnemyCountOverridesTheLevel() {
        builder.maze(MAZE).level(level).enemyCount(2).build();

        verify(factory).create(eq(MAZE), eq(level), eq(2), any());
    }

    @Test
    void enemiesComeFromTheFactory() {
        List<Enemy> made = List.of(
                new Enemy(new Position(3, 1), new RandomWalkStrategy()),
                new Enemy(new Position(5, 2), new RandomWalkStrategy()));
        when(factory.create(any(), any(), anyInt(), any())).thenReturn(made);

        GameSession session = builder.maze(MAZE).level(level).build();

        assertEquals(made, session.getEnemies());
    }

    @Test
    void aGivenRandomSourceIsUsedByTheFactoryAndKeptInTheSession() {
        RandomSource scripted = new ScriptedRandomSource(0);

        GameSession session = builder.maze(MAZE).level(level).randomSource(scripted).build();

        assertSame(scripted, session.getRandomSource());
        verify(factory).create(eq(MAZE), eq(level), eq(4), same(scripted));
    }

    @Test
    void theSameSeedGivesTheSameEnemiesAndTheSameLaterDraws() {
        // A factory that places one enemy using the source it is given, like the real one does.
        when(factory.create(any(), any(), anyInt(), any())).thenAnswer(invocation -> {
            RandomSource random = invocation.getArgument(3);
            return List.of(new Enemy(new Position(random.nextInt(8), random.nextInt(4)), new RandomWalkStrategy()));
        });

        GameSession first = new GameSessionBuilder(factory).maze(MAZE).level(level).seed(7L).build();
        GameSession second = new GameSessionBuilder(factory).maze(MAZE).level(level).seed(7L).build();

        assertEquals(first.getEnemies().get(0).position(), second.getEnemies().get(0).position());
        assertEquals(first.getRandomSource().nextInt(1000), second.getRandomSource().nextInt(1000));
    }

    @Test
    void aFactoryFailureReachesTheCaller() {
        when(factory.create(any(), any(), anyInt(), any()))
                .thenThrow(new IllegalStateException("Maze has only 1 valid enemy spawn cells"));

        assertThrows(IllegalStateException.class, () -> builder.maze(MAZE).level(level).build());
    }

    @Test
    void settersRejectBadValues() {
        assertThrows(NullPointerException.class, () -> new GameSessionBuilder(null));
        assertThrows(NullPointerException.class, () -> builder.maze(null));
        assertThrows(NullPointerException.class, () -> builder.level(null));
        assertThrows(NullPointerException.class, () -> builder.randomSource(null));
        assertThrows(NullPointerException.class, () -> builder.gameId(null));
        assertThrows(IllegalArgumentException.class, () -> builder.gameId("  "));
        assertThrows(IllegalArgumentException.class, () -> builder.enemyCount(-1));
    }
}