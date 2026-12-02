package com.alexu.cse223.labyrinth;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Builds small mazes from text rows for tests, so a test can show its map. The letters are the
 * ones of the maze file format: {@code #} wall, {@code .} floor, {@code S} entrance, {@code E}
 * exit, {@code W} well, and the digits {@code 1} to {@code 9} for loophole pairs (each digit must
 * appear exactly twice).
 *
 * <p>Unlike {@code TextMazeLoader}, this helper accepts any size and does not check that exits are
 * reachable.
 */
public final class TestMazes {

    private TestMazes() {
    }

    /**
     * Parses text rows into a maze.
     *
     * @param rows one string per row, all of the same length
     * @return the maze, with {@code y} counted from the first row
     * @throws IllegalArgumentException on an unknown letter or a loophole digit that does not
     *         appear exactly twice
     */
    public static Maze parse(String... rows) {
        CellType[][] grid = new CellType[rows.length][];
        Map<Character, List<Position>> loopholes = new TreeMap<>();
        for (int y = 0; y < rows.length; y++) {
            grid[y] = new CellType[rows[y].length()];
            for (int x = 0; x < rows[y].length(); x++) {
                char c = rows[y].charAt(x);
                grid[y][x] = switch (c) {
                    case '#' -> CellType.WALL;
                    case '.' -> CellType.FLOOR;
                    case 'S' -> CellType.ENTRANCE;
                    case 'E' -> CellType.EXIT;
                    case 'W' -> CellType.WELL;
                    default -> {
                        if (c < '1' || c > '9') {
                            throw new IllegalArgumentException("bad cell '" + c + "' at (" + x + "," + y + ")");
                        }
                        loopholes.computeIfAbsent(c, k -> new ArrayList<>()).add(new Position(x, y));
                        yield CellType.LOOPHOLE;
                    }
                };
            }
        }
        Map<Position, Position> partners = new HashMap<>();
        for (Map.Entry<Character, List<Position>> e : loopholes.entrySet()) {
            if (e.getValue().size() != 2) {
                throw new IllegalArgumentException("loophole '" + e.getKey() + "' must appear twice");
            }
            partners.put(e.getValue().get(0), e.getValue().get(1));
            partners.put(e.getValue().get(1), e.getValue().get(0));
        }
        return new Maze(grid, partners);
    }
}