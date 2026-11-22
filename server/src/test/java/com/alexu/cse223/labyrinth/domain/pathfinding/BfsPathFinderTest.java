package com.alexu.cse223.labyrinth.domain.pathfinding;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class BfsPathFinderTest {

    private final PathFinder finder = new BfsPathFinder();

    /** Builds a walkability rule from text rows: '.' is walkable, anything else is not. */
    private static Predicate<Position> grid(String... rows) {
        return p -> p.y() >= 0 && p.y() < rows.length
                && p.x() >= 0 && p.x() < rows[p.y()].length()
                && rows[p.y()].charAt(p.x()) == '.';
    }

    @Test
    void pathBetweenEqualCellsIsThatOneCell() {
        Position start = new Position(1, 1);

        Optional<List<Position>> path = finder.findPath(start, start, grid("...", "...", "..."));

        assertEquals(Optional.of(List.of(start)), path);
    }

    @Test
    void straightCorridorGivesEveryCellInOrder() {
        Optional<List<Position>> path =
                finder.findPath(new Position(0, 0), new Position(3, 0), grid("...."));

        assertEquals(Optional.of(List.of(
                new Position(0, 0), new Position(1, 0),
                new Position(2, 0), new Position(3, 0))), path);
    }

    @Test
    void pathGoesAroundAWallAndIsShortest() {
        Predicate<Position> walkable = grid(
                ".....",
                ".###.",
                ".....");

        List<Position> path =
                finder.findPath(new Position(0, 0), new Position(4, 2), walkable).orElseThrow();

        assertEquals(7, path.size());
        assertEquals(new Position(0, 0), path.get(0));
        assertEquals(new Position(4, 2), path.get(path.size() - 1));
        for (Position cell : path) {
            assertTrue(cell.equals(new Position(0, 0)) || cell.equals(new Position(4, 2)) || walkable.test(cell));
        }
    }

    @Test
    void consecutiveCellsOfAPathAreNeighbours() {
        List<Position> path = finder.findPath(
                new Position(0, 0), new Position(4, 2), grid(".....", ".###.", ".....")).orElseThrow();

        for (int i = 1; i < path.size(); i++) {
            assertEquals(1, path.get(i - 1).manhattanDistance(path.get(i)));
        }
    }

    @Test
    void noPathWhenAWallSplitsTheGrid() {
        Optional<List<Position>> path = finder.findPath(
                new Position(0, 0), new Position(2, 0), grid(".#.", ".#.", ".#."));

        assertTrue(path.isEmpty());
    }

    @Test
    void goalIsReachableEvenWhenItIsNotWalkable() {
        Optional<List<Position>> path =
                finder.findPath(new Position(0, 0), new Position(2, 0), grid("..#"));

        assertEquals(3, path.orElseThrow().size());
    }

    @Test
    void cellsBetweenStartAndGoalMustBeWalkable() {
        Optional<List<Position>> path =
                finder.findPath(new Position(0, 0), new Position(2, 0), grid(".#."));

        assertFalse(path.isPresent());
    }

    @Test
    void sameInputsGiveTheSamePath() {
        Predicate<Position> walkable = grid("....", "....", "....");

        List<Position> first = finder.findPath(new Position(0, 0), new Position(3, 2), walkable).orElseThrow();
        List<Position> second = finder.findPath(new Position(0, 0), new Position(3, 2), walkable).orElseThrow();

        assertEquals(first, second);
    }

    @Test
    void nullArgumentsAreRejected() {
        Predicate<Position> walkable = grid(".");
        Position origin = new Position(0, 0);

        assertThrows(NullPointerException.class, () -> finder.findPath(null, origin, walkable));
        assertThrows(NullPointerException.class, () -> finder.findPath(origin, null, walkable));
        assertThrows(NullPointerException.class, () -> finder.findPath(origin, origin, null));
    }
}