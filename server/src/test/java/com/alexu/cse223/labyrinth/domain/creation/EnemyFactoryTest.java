package com.alexu.cse223.labyrinth.domain.creation;

import static org.junit.jupiter.api.Assertions.*;

import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.random.SeededRandomSource;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import com.alexu.cse223.labyrinth.domain.strategy.RandomWalkStrategy;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class EnemyFactoryTest {

    private static final Maze MAZE = maze(
            "########",
            "#S.....#",
            "#.####.#",
            "#......#",
            "#.####.#",
            "#.....E#",
            "########");

    private final EnemyFactory factory = new EnemyFactory(new EnemyPlacer(new BfsPathFinder(), 2));
    private final RecordingLevel level = new RecordingLevel();

    /** A level that remembers every strategy it handed out. */
    private static class RecordingLevel implements LevelDefinition {
        final List<EnemyMovementStrategy> created = new ArrayList<>();

        @Override public String id() { return "TEST"; }
        @Override public int enemyCount() { return 3; }
        @Override public EnemyMovementStrategy newStrategy() {
            EnemyMovementStrategy strategy = new RandomWalkStrategy();
            created.add(strategy);
            return strategy;
        }
    }

    private static Maze maze(String... rows) {
        CellType[][] grid = new CellType[rows.length][rows[0].length()];
        for (int y = 0; y < rows.length; y++) {
            for (int x = 0; x < rows[y].length(); x++) {
                grid[y][x] = switch (rows[y].charAt(x)) {
                    case '#' -> CellType.WALL;
                    case 'S' -> CellType.ENTRANCE;
                    case 'E' -> CellType.EXIT;
                    default -> CellType.FLOOR;
                };
            }
        }
        return new Maze(grid, Map.of());
    }

    private static List<Position> positions(List<Enemy> enemies) {
        return enemies.stream().map(Enemy::position).toList();
    }

    @Test
    void createsTheRequestedNumberOfEnemies() {
        assertEquals(3, factory.create(MAZE, level, 3, new SeededRandomSource(42)).size());
    }

    @Test
    void countOverridesTheLevelsDefault() {
        List<Enemy> enemies = factory.create(MAZE, level, 2, new SeededRandomSource(42));
        assertEquals(2, enemies.size());
        assertEquals(2, level.created.size());
    }

    @Test
    void zeroCountGivesNoEnemies() {
        assertTrue(factory.create(MAZE, level, 0, new SeededRandomSource(42)).isEmpty());
    }

    @Test
    void allEnemiesStandOnDistinctFloorCells() {
        List<Enemy> enemies = factory.create(MAZE, level, 5, new SeededRandomSource(42));
        Set<Position> seen = new HashSet<>();
        for (Enemy enemy : enemies) {
            assertEquals(CellType.FLOOR, MAZE.cellAt(enemy.position()));
            assertTrue(seen.add(enemy.position()), "duplicate position " + enemy.position());
        }
    }

    @Test
    void everyEnemyGetsItsOwnStrategyFromTheLevel() {
        List<Enemy> enemies = factory.create(MAZE, level, 3, new SeededRandomSource(42));
        List<EnemyMovementStrategy> actual = enemies.stream().map(Enemy::strategy).toList();
        assertEquals(3, level.created.size());
        for (int i = 0; i < 3; i++) {
            assertSame(level.created.get(i), actual.get(i));
        }
        assertNotSame(actual.get(0), actual.get(1));
    }

    @Test
    void sameSeedGivesSamePositions() {
        List<Enemy> first = factory.create(MAZE, level, 3, new SeededRandomSource(42));
        List<Enemy> second = factory.create(MAZE, level, 3, new SeededRandomSource(42));
        assertEquals(positions(first), positions(second));
    }

    @Test
    void differentSeedsGiveDifferentPositions() {
        List<Enemy> first = factory.create(MAZE, level, 3, new SeededRandomSource(42));
        List<Enemy> second = factory.create(MAZE, level, 3, new SeededRandomSource(7));
        assertNotEquals(positions(first), positions(second));
    }

    @Test
    void tooManyEnemiesIsRejected() {
        assertThrows(IllegalStateException.class,
                () -> factory.create(MAZE, level, 500, new SeededRandomSource(1)));
    }

    @Test
    void negativeCountIsRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> factory.create(MAZE, level, -1, new SeededRandomSource(1)));
    }

    @Test
    void nullArgumentsAreRejected() {
        assertThrows(NullPointerException.class, () -> new EnemyFactory(null));
        assertThrows(NullPointerException.class,
                () -> factory.create(MAZE, null, 1, new SeededRandomSource(1)));
        assertThrows(NullPointerException.class,
                () -> factory.create(null, level, 1, new SeededRandomSource(1)));
        assertThrows(NullPointerException.class, () -> factory.create(MAZE, level, 1, null));
    }
}