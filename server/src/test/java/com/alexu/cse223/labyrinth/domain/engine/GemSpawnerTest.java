package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import com.alexu.cse223.labyrinth.domain.random.SeededRandomSource;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;

class GemSpawnerTest {

    private static final CellType W = CellType.WALL;
    private static final CellType F = CellType.FLOOR;
    private static final CellType N = CellType.ENTRANCE;
    private static final CellType X = CellType.EXIT;
    private static final CellType P = CellType.WELL;

    /**
     * Row-major FLOOR cells are (1,1) (2,1) (1,2) (3,2) (1,3).
     * <pre>
     * # # # # #
     * # F F # #     y=1
     * # F P F #     y=2   well at (2,2)
     * # F N X #     y=3   entrance (2,3), exit (3,3)
     * # # # # #
     * </pre>
     */
    private static Maze maze() {
        CellType[][] grid = {
            {W, W, W, W, W},
            {W, F, F, W, W},
            {W, F, P, F, W},
            {W, F, N, X, W},
            {W, W, W, W, W},
        };
        return new Maze(grid, Map.of());
    }

    /** Scripted draws, and a record of how many of each kind were taken. */
    private static final class Script implements RandomSource {
        private final double[] doubles;
        private final int[] ints;
        int doubleDraws;
        int intDraws;
        int lastBound = -1;

        Script(double[] doubles, int[] ints) {
            this.doubles = doubles;
            this.ints = ints;
        }

        @Override
        public int nextInt(int bound) {
            lastBound = bound;
            return ints[intDraws++];
        }

        @Override
        public double nextDouble() {
            return doubles[doubleDraws++];
        }
    }

    @Test
    void spawnsOnlyWhenTheProbabilityCheckPasses() {
        GemSpawner spawner = new GemSpawner(0.15, 3);

        Script miss = new Script(new double[] {0.15}, new int[] {});
        assertEquals(Optional.empty(), spawner.trySpawn(maze(), Set.of(), 0, miss));
        assertEquals(1, miss.doubleDraws);
        assertEquals(0, miss.intDraws);

        Script hit = new Script(new double[] {0.1499}, new int[] {0});
        assertTrue(spawner.trySpawn(maze(), Set.of(), 0, hit).isPresent());
    }

    @Test
    void pickedCellFollowsRowMajorOrderOfFreeFloor() {
        GemSpawner spawner = new GemSpawner(1.0, 3);
        Script script = new Script(new double[] {0.0}, new int[] {1});

        Optional<Position> spawned = spawner.trySpawn(maze(), Set.of(), 0, script);

        assertEquals(Optional.of(new Position(2, 1)), spawned);
        assertEquals(5, script.lastBound);
    }

    @Test
    void occupiedCellsAreSkippedWhenCountingFreeCells() {
        GemSpawner spawner = new GemSpawner(1.0, 3);
        Set<Position> occupied = Set.of(new Position(1, 1), new Position(1, 2));
        Script script = new Script(new double[] {0.0}, new int[] {0});

        Optional<Position> spawned = spawner.trySpawn(maze(), occupied, 0, script);

        assertEquals(3, script.lastBound);
        assertEquals(Optional.of(new Position(2, 1)), spawned);
    }

    @Test
    void neverDrawsWhenTheBoardIsFull() {
        GemSpawner spawner = new GemSpawner(1.0, 3);
        Script script = new Script(new double[] {}, new int[] {});

        assertEquals(Optional.empty(), spawner.trySpawn(maze(), Set.of(), 3, script));
        assertEquals(Optional.empty(), spawner.trySpawn(maze(), Set.of(), 4, script));
        assertEquals(0, script.doubleDraws);
        assertEquals(0, script.intDraws);
    }

    @Test
    void maxGemsOfZeroNeverSpawns() {
        GemSpawner spawner = new GemSpawner(1.0, 0);
        Script script = new Script(new double[] {}, new int[] {});

        assertEquals(Optional.empty(), spawner.trySpawn(maze(), Set.of(), 0, script));
        assertEquals(0, script.doubleDraws);
    }

    @Test
    void noFreeCellMeansNoGemAndNoPositionDraw() {
        GemSpawner spawner = new GemSpawner(1.0, 3);
        Set<Position> allFloor = new HashSet<>(maze().positionsOf(CellType.FLOOR));
        Script script = new Script(new double[] {0.0}, new int[] {});

        assertEquals(Optional.empty(), spawner.trySpawn(maze(), allFloor, 0, script));
        assertEquals(1, script.doubleDraws);
        assertEquals(0, script.intDraws);
    }

    @Test
    void gemsLandOnlyOnFreeFloorCells() {
        GemSpawner spawner = new GemSpawner(1.0, 3);
        Maze maze = maze();
        Set<Position> occupied = Set.of(new Position(1, 1), new Position(3, 2));
        RandomSource random = new SeededRandomSource(7);

        for (int i = 0; i < 200; i++) {
            Position spawned = spawner.trySpawn(maze, occupied, 0, random).orElseThrow();
            assertEquals(CellType.FLOOR, maze.cellAt(spawned));
            assertFalse(occupied.contains(spawned));
        }
    }

    @Test
    void probabilityZeroNeverSpawnsAndOneAlwaysSpawns() {
        Maze maze = maze();
        RandomSource random = new SeededRandomSource(3);
        GemSpawner never = new GemSpawner(0.0, 3);
        GemSpawner always = new GemSpawner(1.0, 3);

        for (int i = 0; i < 100; i++) {
            assertTrue(never.trySpawn(maze, Set.of(), 0, random).isEmpty());
            assertTrue(always.trySpawn(maze, Set.of(), 0, random).isPresent());
        }
    }

    @Test
    void sameSeedReplaysTheSameSpawns() {
        assertEquals(simulate(42), simulate(42));
    }

    @Test
    void differentSeedsGiveDifferentSpawns() {
        assertFalse(simulate(1).equals(simulate(2)));
    }

    /** Plays 60 turns of spawning and collects the gems the spawner places. */
    private static List<Optional<Position>> simulate(long seed) {
        GemSpawner spawner = new GemSpawner(0.5, 3);
        Maze maze = maze();
        RandomSource random = new SeededRandomSource(seed);
        Set<Position> gems = new HashSet<>();
        List<Optional<Position>> result = new ArrayList<>();
        for (int turn = 0; turn < 60; turn++) {
            Optional<Position> spawned = spawner.trySpawn(maze, gems, gems.size(), random);
            spawned.ifPresent(gems::add);
            result.add(spawned);
            if (turn % 7 == 6) {
                gems.clear();
            }
        }
        return result;
    }

    @Test
    void rejectsInvalidConfigurationAndArguments() {
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(-0.1, 3));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(1.1, 3));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(Double.NaN, 3));
        assertThrows(IllegalArgumentException.class, () -> new GemSpawner(0.5, -1));
        GemSpawner spawner = new GemSpawner(0.5, 3);
        RandomSource random = new SeededRandomSource(1);
        assertThrows(IllegalArgumentException.class, () -> spawner.trySpawn(maze(), Set.of(), -1, random));
        assertThrows(NullPointerException.class, () -> spawner.trySpawn(null, Set.of(), 0, random));
        assertThrows(NullPointerException.class, () -> spawner.trySpawn(maze(), null, 0, random));
        assertThrows(NullPointerException.class, () -> spawner.trySpawn(maze(), Set.of(), 0, null));
    }
}
