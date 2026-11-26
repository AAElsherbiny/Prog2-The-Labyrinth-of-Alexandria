package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TextMazeLoaderTest {

    private static final String WALL_ROW = "########";

    private static final String VALID = String.join("\n",
            "########",
            "#S...#E#",
            "#.##.#.#",
            "#.#1.W.#",
            "#.#..#.#",
            "#...##.#",
            "#1.....#",
            "########") + "\n";

    private static Maze load(String text) {
        return new TextMazeLoader("test", text, new BfsPathFinder()).load();
    }

    private static InvalidMazeException rejected(String text) {
        return assertThrows(InvalidMazeException.class, () -> load(text));
    }

    /** Returns the maze text with one cell replaced. */
    private static String withCell(String maze, int x, int y, char c) {
        String[] rows = maze.split("\n");
        StringBuilder row = new StringBuilder(rows[y]);
        row.setCharAt(x, c);
        rows[y] = row.toString();
        return String.join("\n", rows) + "\n";
    }

    /** A walled w x h box of floor with S at (1,1) and E at (w-2,h-2). */
    private static String box(int w, int h) {
        StringBuilder sb = new StringBuilder();
        for (int y = 0; y < h; y++) {
            boolean edge = y == 0 || y == h - 1;
            sb.append(edge ? "#".repeat(w) : "#" + ".".repeat(w - 2) + "#").append("\n");
        }
        return withCell(withCell(sb.toString(), 1, 1, 'S'), w - 2, h - 2, 'E');
    }

    /** An 8-row maze built from the given rows; missing rows at the bottom are filled with walls. */
    private static String eightRows(String... rows) {
        List<String> all = new ArrayList<>(List.of(rows));
        while (all.size() < 8) {
            all.add(WALL_ROW);
        }
        return String.join("\n", all) + "\n";
    }

    // ---- valid mazes ----

    @Test
    void loadsValidExample() {
        Maze maze = load(VALID);
        assertEquals(CellType.ENTRANCE, maze.cellAt(new Position(1, 1)));
        assertEquals(CellType.EXIT, maze.cellAt(new Position(6, 1)));
        assertEquals(CellType.WELL, maze.cellAt(new Position(5, 3)));
        assertEquals(CellType.WALL, maze.cellAt(new Position(0, 0)));
    }

    @Test
    void pairsLoopholesBothWays() {
        Maze maze = load(VALID);
        Position a = new Position(3, 3);
        Position b = new Position(1, 6);
        assertEquals(Optional.of(b), maze.loopholePartner(a));
        assertEquals(Optional.of(a), maze.loopholePartner(b));
    }

    @Test
    void loadsFromClasspath() {
        assertNotNull(TextMazeLoader.fromClasspath("valid-example", new BfsPathFinder()).load());
    }

    @Test
    void loadsFromFile(@TempDir Path dir) throws IOException {
        Path file = dir.resolve("m.txt");
        Files.writeString(file, VALID);
        assertNotNull(TextMazeLoader.fromFile(file, new BfsPathFinder()).load());
    }

    @Test
    void acceptsSizeLimitsAndMultipleExits() {
        assertNotNull(load(box(8, 8)));
        assertNotNull(load(box(40, 40)));
        assertNotNull(load(withCell(VALID, 1, 5, 'E')));          // second exit
    }

    @Test
    void acceptsTrailingNewlineOrNone() {
        assertNotNull(load(VALID.stripTrailing()));
    }

    @Test
    void acceptsWindowsLineEndings() {
        assertNotNull(load(VALID.replace("\n", "\r\n")));
    }

    @Test
    void bordersDoNotHaveToBeWalls() {
        String open = String.join("\n",
                "S.......", "........", "........", "........",
                "........", "........", "........", ".......E") + "\n";
        assertNotNull(load(open));
    }

    @Test
    void loopholeCanBridgeTwoRegions() {
        // the wall in column 3 separates S from E; only the loophole pair connects the sides
        String text = eightRows(WALL_ROW, "#S1#1.E#", "#..#...#", "#..#...#",
                "#..#...#", "#..#...#", "#..#...#", WALL_ROW);
        assertNotNull(load(text));
    }

    @Test
    void loopholeCanBypassAWell() {
        // walking straight through the well is impossible, but the loophole jumps over it
        assertNotNull(load(eightRows(WALL_ROW, "#S1W.1E#")));
    }

    // ---- size and shape ----

    @Test
    void rejectsTooSmallAndTooLarge() {
        assertTrue(rejected(box(7, 8)).getMessage().contains("width"));
        assertTrue(rejected(box(8, 7)).getMessage().contains("height"));
        assertTrue(rejected(box(41, 8)).getMessage().contains("width"));
        assertTrue(rejected(box(8, 41)).getMessage().contains("height"));
    }

    @Test
    void rejectsEmptyText() {
        rejected("");
    }

    @Test
    void rejectsRaggedRows() {
        String ragged = VALID.replace("#.##.#.#", "#.##.#.");
        assertTrue(rejected(ragged).getMessage().contains("row 2"));
    }

    @Test
    void rejectsBlankLineInTheMiddle() {
        rejected(VALID.replace("#.##.#.#\n", "\n#.##.#.#\n"));
    }

    @Test
    void rejectsIllegalCharacters() {
        assertTrue(rejected(withCell(VALID, 2, 1, 'x')).getMessage().contains("illegal"));
        rejected(withCell(VALID, 2, 1, '0'));
        rejected(withCell(VALID, 2, 1, ' '));
    }

    // ---- entrance and exit ----

    @Test
    void rejectsMissingEntrance() {
        assertTrue(rejected(withCell(VALID, 1, 1, '.')).getMessage().contains("entrance"));
    }

    @Test
    void rejectsTwoEntrances() {
        assertTrue(rejected(withCell(VALID, 2, 1, 'S')).getMessage().contains("entrance"));
    }

    @Test
    void rejectsMissingExit() {
        assertTrue(rejected(withCell(VALID, 6, 1, '.')).getMessage().contains("exit"));
    }

    // ---- loopholes ----

    @Test
    void rejectsUnpairedLoophole() {
        assertTrue(rejected(withCell(VALID, 1, 6, '.')).getMessage().contains("loophole"));
    }

    @Test
    void rejectsThreeCellsWithSameDigit() {
        assertTrue(rejected(withCell(VALID, 2, 6, '1')).getMessage().contains("loophole"));
    }

    // ---- reachability ----

    @Test
    void rejectsWalledOffExit() {
        assertTrue(rejected(withCell(VALID, 6, 2, '#')).getMessage().contains("not reachable"));
    }

    @Test
    void rejectsExitBehindAWell() {
        assertTrue(rejected(eightRows(WALL_ROW, "#S.W..E#")).getMessage().contains("not reachable"));
    }

    @Test
    void rejectsExitThatNeedsWalkingOverALoophole() {
        // S reaches the loophole at (3,1) but lands in the pocket on row 3, and cannot jump back:
        // arriving through a loophole does not trigger it again
        String text = eightRows(WALL_ROW, "#S.1.E.#", WALL_ROW, "#1.....#");
        assertTrue(rejected(text).getMessage().contains("not reachable"));
    }

    // ---- sources ----

    @Test
    void unknownIdIsRejected() {
        assertThrows(InvalidMazeException.class,
                () -> TextMazeLoader.fromClasspath("no-such-maze", new BfsPathFinder()));
    }

    @Test
    void missingFileIsRejected() {
        assertThrows(InvalidMazeException.class,
                () -> TextMazeLoader.fromFile(Path.of("does-not-exist.txt"), new BfsPathFinder()));
    }
}