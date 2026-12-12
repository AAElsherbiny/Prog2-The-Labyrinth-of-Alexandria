package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.adapter.InMemoryMazeCatalog;
import com.alexu.cse223.labyrinth.config.GameSettings;
import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.GemSpawner;
import com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import com.alexu.cse223.labyrinth.domain.strategy.EasyLevel;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.GreedyChaseStrategy;
import com.alexu.cse223.labyrinth.domain.strategy.HardLevel;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import com.alexu.cse223.labyrinth.domain.strategy.MediumLevel;
import com.alexu.cse223.labyrinth.domain.strategy.RandomWalkStrategy;
import com.alexu.cse223.labyrinth.domain.strategy.ShortestPathChaseStrategy;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/**
 * Tests {@link GameSessionBuilder} together with the real {@link EnemyFactory}, the real levels and
 * the two shipped mazes. {@code GameSessionBuilderTest} covers the builder alone, with a fake
 * factory; this class proves that the real parts fit together and that a seed fixes the game.
 */
class GameSessionBuilderIntegrationTest {

    private static final PathFinder PATH_FINDER = new BfsPathFinder();
    private static final InMemoryMazeCatalog CATALOG = InMemoryMazeCatalog.withShippedMazes(PATH_FINDER);
    private static final List<String> MAZE_IDS = List.of("entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress");
    private static final GameSettings SETTINGS = new GameSettings(0.15, 3, 4, 5, 3);
    private static final int MIN_DISTANCE = SETTINGS.enemyMinDistanceFromEntrance();

    private final EnemyFactory factory = new EnemyFactory(new EnemyPlacer(PATH_FINDER, MIN_DISTANCE));
    private final List<LevelDefinition> levels =
            List.of(new EasyLevel(), new MediumLevel(SETTINGS), new HardLevel(PATH_FINDER));

    private GameSession build(String mazeId, LevelDefinition level, long seed) {
        return new GameSessionBuilder(factory).maze(CATALOG.load(mazeId)).level(level).seed(seed).build();
    }

    private static List<Position> enemyPositions(GameSession session) {
        return session.getEnemies().stream().map(Enemy::position).toList();
    }

    @Test
    void everyLevelGetsItsOwnNumberOfEnemiesOnValidCells() {
        for (String mazeId : MAZE_IDS) {
            for (LevelDefinition level : levels) {
                GameSession session = build(mazeId, level, 42L);
                Maze maze = session.getMaze();
                List<Position> positions = enemyPositions(session);

                assertEquals(level.enemyCount(), positions.size());
                assertEquals(positions.size(), new HashSet<>(positions).size());
                for (Position position : positions) {
                    assertEquals(CellType.FLOOR, maze.cellAt(position));
                    assertTrue(position.manhattanDistance(maze.entrance()) >= MIN_DISTANCE);
                }
                assertEquals(maze.entrance(), session.getHero().position());
                assertEquals(level.id(), session.getLevel());
            }
        }
    }

    @Test
    void eachEnemyUsesTheStrategyOfItsLevel() {
        assertStrategy(new EasyLevel(), RandomWalkStrategy.class);
        assertStrategy(new MediumLevel(SETTINGS), GreedyChaseStrategy.class);
        assertStrategy(new HardLevel(PATH_FINDER), ShortestPathChaseStrategy.class);
    }

    private void assertStrategy(LevelDefinition level, Class<?> expected) {
        GameSession session = build("kom-el-shoqafa", level, 1L);
        for (Enemy enemy : session.getEnemies()) {
            assertEquals(expected, enemy.strategy().getClass());
        }
    }

    @Test
    void theSameSeedGivesTheSameEnemyPositions() {
        for (String mazeId : MAZE_IDS) {
            for (LevelDefinition level : levels) {
                assertEquals(enemyPositions(build(mazeId, level, 42L)), enemyPositions(build(mazeId, level, 42L)));
            }
        }
    }

    @Test
    void differentSeedsGiveDifferentPlacementsSomewhere() {
        Set<List<Position>> placements = new HashSet<>();
        for (long seed = 1; seed <= 10; seed++) {
            placements.add(enemyPositions(build("kom-el-shoqafa", new HardLevel(PATH_FINDER), seed)));
        }

        assertTrue(placements.size() > 1);
    }

    @Test
    void theSameSeedGivesTheSameLaterDraws() {
        GameSession first = build("kom-el-shoqafa", new HardLevel(PATH_FINDER), 7L);
        GameSession second = build("kom-el-shoqafa", new HardLevel(PATH_FINDER), 7L);

        assertEquals(first.getRandomSource().nextInt(1000), second.getRandomSource().nextInt(1000));
        assertEquals(first.getRandomSource().nextDouble(), second.getRandomSource().nextDouble());
    }

    @Test
    void twoGamesWithTheSameSeedPlayIdenticallyTurnByTurn() {
        for (LevelDefinition level : levels) {
            GameSession first = build("kom-el-shoqafa", level, 7L);
            GameSession second = build("kom-el-shoqafa", level, 7L);
            TurnEngine firstEngine = new TurnEngine(new EventBus(), new GemSpawner(SETTINGS.gemProbability(), SETTINGS.maxGems()));
            TurnEngine secondEngine = new TurnEngine(new EventBus(), new GemSpawner(SETTINGS.gemProbability(), SETTINGS.maxGems()));
            Direction[] moves = {Direction.RIGHT, Direction.DOWN, Direction.RIGHT, Direction.DOWN,
                    Direction.LEFT, Direction.UP};

            int turnsPlayed = 0;
            for (int i = 0; i < 60 && first.getOutcome() == null; i++) {
                Direction move = moves[i % moves.length];
                boolean playedFirst = play(firstEngine, first, move);
                boolean playedSecond = play(secondEngine, second, move);

                assertEquals(playedFirst, playedSecond);
                assertEquals(describe(first), describe(second));
                if (playedFirst) {
                    turnsPlayed++;
                }
            }
            assertTrue(turnsPlayed > 0);
        }
    }

    /** Plays one move; returns false when the move was illegal (a wall), which changes nothing. */
    private static boolean play(TurnEngine engine, GameSession session, Direction move) {
        try {
            engine.playTurn(session, move);
            return true;
        } catch (IllegalMoveException wall) {
            return false;
        }
    }

    /** One line holding everything that can differ between two games. */
    private static String describe(GameSession session) {
        List<Position> gems = new ArrayList<>(session.getGems());
        gems.sort(Comparator.comparingInt(Position::y).thenComparingInt(Position::x));
        return session.getHero().position() + " lives=" + session.getHero().lives()
                + " turn=" + session.getTurnCount() + " gemsCollected=" + session.getGemsCollected()
                + " gems=" + gems + " enemies=" + enemyPositions(session) + " outcome=" + session.getOutcome();
    }
}