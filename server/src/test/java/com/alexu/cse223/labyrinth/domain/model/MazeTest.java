package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

public class MazeTest {

    // 6 wide, 4 high. Loopholes at (4,0) and (1,2). Entrance (1,0), exit (4,2), well (3,2).
    private static final String[] ROWS = {
        "#S..L#",
        "#.##.#",
        "#L.WE#",
        "######"
    };

    private static final Position LOOP_A = new Position(4, 0);
    private static final Position LOOP_B = new Position(1, 2);

    private static CellType[][] gridFrom(String... rows) {
        CellType[][] grid = new CellType[rows.length][];
        for (int y = 0; y < rows.length; y++) {
            grid[y] = new CellType[rows[y].length()];
            for (int x = 0; x < rows[y].length(); x++) {
                grid[y][x] = switch (rows[y].charAt(x)) {
                    case '#' -> CellType.WALL;
                    case '.' -> CellType.FLOOR;
                    case 'S' -> CellType.ENTRANCE;
                    case 'E' -> CellType.EXIT;
                    case 'W' -> CellType.WELL;
                    case 'L' -> CellType.LOOPHOLE;
                    default -> throw new IllegalArgumentException("Unknown char " + rows[y].charAt(x));
                };
            }
        }
        return grid;
    }

    private static Maze sampleMaze() {
        return new Maze(gridFrom(ROWS), Map.of(LOOP_A, LOOP_B, LOOP_B, LOOP_A));
    }

    @Test
    void reportsItsSize() {
        Maze maze = sampleMaze();
        assertEquals(6, maze.width());
        assertEquals(4, maze.height());
    }

    @Test
    void isInsideAcceptsAllFourCorners() {
        Maze maze = sampleMaze();
        assertTrue(maze.isInside(new Position(0, 0)));
        assertTrue(maze.isInside(new Position(5, 0)));
        assertTrue(maze.isInside(new Position(0, 3)));
        assertTrue(maze.isInside(new Position(5, 3)));
    }

    @Test
    void isInsideRejectsJustOutsideEveryEdge() {
        Maze maze = sampleMaze();
        assertFalse(maze.isInside(new Position(-1, 0)));
        assertFalse(maze.isInside(new Position(6, 0)));
        assertFalse(maze.isInside(new Position(0, -1)));
        assertFalse(maze.isInside(new Position(0, 4)));
    }

    @Test
    void cellAtReturnsTheTerrain() {
        Maze maze = sampleMaze();
        assertEquals(CellType.WALL, maze.cellAt(new Position(0, 0)));
        assertEquals(CellType.ENTRANCE, maze.cellAt(new Position(1, 0)));
        assertEquals(CellType.FLOOR, maze.cellAt(new Position(2, 0)));
        assertEquals(CellType.LOOPHOLE, maze.cellAt(LOOP_A));
        assertEquals(CellType.WELL, maze.cellAt(new Position(3, 2)));
        assertEquals(CellType.EXIT, maze.cellAt(new Position(4, 2)));
    }

    @Test
    void cellAtOutsideTheGridThrows() {
        Maze maze = sampleMaze();
        assertThrows(IllegalArgumentException.class, () -> maze.cellAt(new Position(-1, 0)));
        assertThrows(IllegalArgumentException.class, () -> maze.cellAt(new Position(0, 4)));
    }

    @Test
    void heroCannotWalkOnWallsOrOutsideButCanOnEverythingElse() {
        Maze maze = sampleMaze();
        assertFalse(maze.isWalkable(new Position(0, 0)));
        assertFalse(maze.isWalkable(new Position(-1, 0)));
        assertTrue(maze.isWalkable(new Position(2, 0)));
        assertTrue(maze.isWalkable(new Position(1, 0)));
        assertTrue(maze.isWalkable(new Position(4, 2)));
        assertTrue(maze.isWalkable(new Position(3, 2)));
        assertTrue(maze.isWalkable(LOOP_A));
    }

    @Test
    void enemiesCanOnlyStandOnPlainFloor() {
        Maze maze = sampleMaze();
        assertTrue(maze.isEnemyWalkable(new Position(2, 0)));
        assertFalse(maze.isEnemyWalkable(new Position(0, 0)));
        assertFalse(maze.isEnemyWalkable(new Position(1, 0)));
        assertFalse(maze.isEnemyWalkable(new Position(4, 2)));
        assertFalse(maze.isEnemyWalkable(new Position(3, 2)));
        assertFalse(maze.isEnemyWalkable(LOOP_A));
        assertFalse(maze.isEnemyWalkable(new Position(-1, 0)));
    }

    @Test
    void findsTheEntranceAndTheExits() {
        Maze maze = sampleMaze();
        assertEquals(new Position(1, 0), maze.entrance());
        assertEquals(List.of(new Position(4, 2)), maze.exits());
    }

    @Test
    void entranceThrowsWhenTheMazeHasNone() {
        Maze noEntrance = new Maze(gridFrom("#..#", "#.E#"), Map.of());
        assertThrows(IllegalStateException.class, noEntrance::entrance);
    }

    @Test
    void loopholePartnerWorksInBothDirections() {
        Maze maze = sampleMaze();
        assertEquals(LOOP_B, maze.loopholePartner(LOOP_A).orElseThrow());
        assertEquals(LOOP_A, maze.loopholePartner(LOOP_B).orElseThrow());
    }

    @Test
    void loopholePartnerIsEmptyForNonLoopholes() {
        assertTrue(sampleMaze().loopholePartner(new Position(2, 0)).isEmpty());
    }

    @Test
    void positionsOfListsMatchingCellsRowByRow() {
        Maze maze = sampleMaze();
        assertEquals(
            List.of(new Position(2, 0), new Position(3, 0), new Position(1, 1),
                    new Position(4, 1), new Position(2, 2)),
            maze.positionsOf(CellType.FLOOR));
        assertEquals(List.of(LOOP_A, LOOP_B), maze.positionsOf(CellType.LOOPHOLE));
    }

    @Test
    void rejectsAnEmptyGrid() {
        assertThrows(IllegalArgumentException.class, () -> new Maze(new CellType[0][], Map.of()));
    }

    @Test
    void rejectsAGridWhoseRowsHaveNoCells() {
        CellType[][] noColumns = { {} };
        assertThrows(IllegalArgumentException.class, () -> new Maze(noColumns, Map.of()));
    }

    @Test
    void rejectsRowsOfDifferentLengths() {
        CellType[][] ragged = {
            {CellType.WALL, CellType.WALL},
            {CellType.WALL}
        };
        assertThrows(IllegalArgumentException.class, () -> new Maze(ragged, Map.of()));
    }

    @Test
    void changingTheOriginalArrayAfterwardsDoesNotAffectTheMaze() {
        CellType[][] grid = gridFrom(ROWS);
        Maze maze = new Maze(grid, Map.of(LOOP_A, LOOP_B, LOOP_B, LOOP_A));
        grid[0][0] = CellType.FLOOR;
        assertEquals(CellType.WALL, maze.cellAt(new Position(0, 0)));
    }
}
