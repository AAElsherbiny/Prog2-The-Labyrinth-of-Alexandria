package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class EnemyPlacerTest {

    /** Answers with scripted values in order and records every bound it was asked for. */
    private static final class ScriptedDraws implements RandomSource {
        private final int[] answers;
        private final List<Integer> bounds = new ArrayList<>();

        ScriptedDraws(int... answers) {
            this.answers = answers;
        }

        @Override
        public int nextInt(int bound) {
            int answer = answers[bounds.size()];
            bounds.add(bound);
            if (answer >= bound) {
                throw new IllegalStateException("answer " + answer + " is outside bound " + bound);
            }
            return answer;
        }

        @Override
        public double nextDouble() {
            throw new IllegalStateException("not expected");
        }
    }

    /** Builds a maze from text rows: # wall, . floor, S entrance, E exit, X well. */
    private static Maze maze(String... rows) {
        CellType[][] grid = new CellType[rows.length][];
        for (int y = 0; y < rows.length; y++) {
            grid[y] = new CellType[rows[y].length()];
            for (int x = 0; x < rows[y].length(); x++) {
                grid[y][x] = switch (rows[y].charAt(x)) {
                    case '#' -> CellType.WALL;
                    case '.' -> CellType.FLOOR;
                    case 'S' -> CellType.ENTRANCE;
                    case 'E' -> CellType.EXIT;
                    case 'X' -> CellType.WELL;
                    default -> throw new IllegalArgumentException("bad cell: " + rows[y].charAt(x));
                };
            }
        }
        return new Maze(grid, Map.of());
    }

    private EnemyPlacer placer(int minDistance) {
        return new EnemyPlacer(new BfsPathFinder(), minDistance);
    }

    @Test
    void drawsFromValidCellsInRowMajorOrder() {
        Maze corridor = maze("#####", "S...E", "#####");
        ScriptedDraws random = new ScriptedDraws(0, 0);

        List<Position> placed = placer(0).place(corridor, 2, random);

        assertEquals(List.of(new Position(1, 1), new Position(2, 1)), placed);
        assertEquals(List.of(3, 2), random.bounds);
    }

    @Test
    void theDrawnIndexSelectsTheCell() {
        Maze corridor = maze("#####", "S...E", "#####");

        List<Position> placed = placer(0).place(corridor, 1, new ScriptedDraws(2));

        assertEquals(List.of(new Position(3, 1)), placed);
    }

    @Test
    void cellsTooCloseToTheEntranceAreSkipped() {
        Maze corridor = maze("#####", "S...E", "#####");

        List<Position> placed = placer(2).place(corridor, 1, new ScriptedDraws(0));

        assertEquals(List.of(new Position(2, 1)), placed);
    }

    @Test
    void placedCellsAreDistinct() {
        Maze corridor = maze("#####", "S...E", "#####");

        List<Position> placed = placer(0).place(corridor, 3, new ScriptedDraws(0, 0, 0));

        assertEquals(3, placed.stream().distinct().count());
    }

    @Test
    void cellsBehindAWellAreNeverUsed() {
        Maze behindWell = maze("#######", "S..X..#", "#######");

        List<Position> placed = placer(0).place(behindWell, 2, new ScriptedDraws(0, 0));

        assertEquals(List.of(new Position(1, 1), new Position(2, 1)), placed);
        assertThrows(IllegalStateException.class, () -> placer(0).place(behindWell, 3, new ScriptedDraws(0, 0, 0)));
    }

    @Test
    void aCellWithNoEnemyWalkableNeighbourIsNotValid() {
        Maze singleCell = maze("####", "S.##", "####");

        assertThrows(IllegalStateException.class, () -> placer(0).place(singleCell, 1, new ScriptedDraws(0)));
    }

    @Test
    void tooManyEnemiesFailsClearly() {
        Maze corridor = maze("#####", "S...E", "#####");

        IllegalStateException error =
                assertThrows(IllegalStateException.class, () -> placer(0).place(corridor, 4, new ScriptedDraws()));

        assertTrue(error.getMessage().contains("3"));
        assertTrue(error.getMessage().contains("4"));
    }

    @Test
    void zeroEnemiesDrawsNothing() {
        Maze corridor = maze("#####", "S...E", "#####");
        ScriptedDraws random = new ScriptedDraws();

        assertEquals(List.of(), placer(0).place(corridor, 0, random));
        assertTrue(random.bounds.isEmpty());
    }

    @Test
    void badArgumentsAreRejected() {
        Maze corridor = maze("#####", "S...E", "#####");

        assertThrows(IllegalArgumentException.class, () -> new EnemyPlacer(new BfsPathFinder(), -1));
        assertThrows(NullPointerException.class, () -> new EnemyPlacer(null, 0));
        assertThrows(IllegalArgumentException.class, () -> placer(0).place(corridor, -1, new ScriptedDraws()));
        assertThrows(NullPointerException.class, () -> placer(0).place(null, 1, new ScriptedDraws(0)));
        assertThrows(NullPointerException.class, () -> placer(0).place(corridor, 1, null));
    }
}