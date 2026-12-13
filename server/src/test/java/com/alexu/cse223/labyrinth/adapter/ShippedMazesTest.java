package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.random.SeededRandomSource;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Checks every maze shipped in {@code src/main/resources/mazes/}: it must pass the loader and
 * also the team's design rules for enemies (DECISIONS.md, "Stuck enemies").
 */
class ShippedMazesTest {

    /** Most enemies a level asks for today (HARD, decision D4). */
    private static final int HARD_ENEMIES = 4;

    /** Minimum spawn distance from the entrance, the value set in application.properties. */
    private static final int MIN_DISTANCE = 6;

    private static Maze load(String id) {
        return TextMazeLoader.fromClasspath(id, new BfsPathFinder()).load();
    }

    @ParameterizedTest
    @ValueSource(strings = {"entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress"})
    void loadsFromTheClasspath(String id) {
        assertDoesNotThrow(() -> load(id));
    }

    @ParameterizedTest
    @ValueSource(strings = {"entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress"})
    void hasRoomForAHardLevelGame(String id) {
        Maze maze = load(id);
        EnemyPlacer placer = new EnemyPlacer(new BfsPathFinder(), MIN_DISTANCE);
        List<Position> placed = placer.place(maze, HARD_ENEMIES, new SeededRandomSource(42));
        assertEquals(HARD_ENEMIES, placed.size());
    }

    @ParameterizedTest
    @ValueSource(strings = {"entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress"})
    void enemiesCanReachEveryFloorCell(String id) {
        Maze maze = load(id);
        List<Position> floor = maze.positionsOf(CellType.FLOOR);
        Position first = floor.get(0);
        BfsPathFinder bfs = new BfsPathFinder();
        for (Position cell : floor) {
            assertTrue(bfs.findPath(first, cell, maze::isEnemyWalkable).isPresent(),
                    id + ": floor cell " + cell + " is cut off from the other floor cells");
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress"})
    void wellsAndLoopholesSitInOpenAreas(String id) {
        Maze maze = load(id);
        for (CellType type : List.of(CellType.WELL, CellType.LOOPHOLE)) {
            for (Position cell : maze.positionsOf(type)) {
                int open = 0;
                for (Direction d : Direction.values()) {
                    if (maze.isWalkable(cell.move(d))) {
                        open++;
                    }
                }
                assertTrue(open >= 3, id + ": " + type + " at " + cell
                        + " has only " + open + " open neighbours; place it in a room, not a corridor");
            }
        }
    }
}