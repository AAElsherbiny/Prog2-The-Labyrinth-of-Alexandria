package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;

/**
 * Loads a maze from the plain-text grid format described in {@code docs/maze-format.md}.
 * Every rule of that format is checked in {@link #load()}; nothing is silently repaired.
 */
public class TextMazeLoader implements MazeSource {
    
    /** Smallest allowed width or height, in cells. */
    public static final int MIN_SIZE = 8;
    /** Largest allowed width or height, in cells. */
    public static final int MAX_SIZE = 40;

    private static final String RESOURCE_DIR = "/mazes/";

    private final String name;
    private final String text;
    private final PathFinder pathFinder;


    /**
     * Creates a loader over maze text that is already in memory. Nothing is parsed or validated
     * until {@link #load()} is called.
     *
     * @param name       label used in error messages (usually the maze id or file name)
     * @param text       the whole maze file content
     * @param pathFinder shared BFS used for the exit-reachability check
     * @throws NullPointerException if any argument is null
     */
    public TextMazeLoader(String name, String text, PathFinder pathFinder) {
        this.name = Objects.requireNonNull(name);
        this.text = Objects.requireNonNull(text);
        this.pathFinder = Objects.requireNonNull(pathFinder);
    }

    /**
     * Creates a loader for a shipped maze found at {@code /mazes/<id>.txt} on the classpath.
     *
     * @param id         maze id, the file name without {@code .txt}
     * @param pathFinder shared BFS
     * @return a loader ready to call {@link #load()}
     * @throws InvalidMazeException if no such resource exists or it cannot be read
     */
    public static TextMazeLoader fromClasspath(String id, PathFinder pathFinder) {
        String path = RESOURCE_DIR + id + ".txt";
        try (InputStream in = TextMazeLoader.class.getResourceAsStream(path)) {
            if (in == null) {
                throw new InvalidMazeException("Maze '" + id + "' not found (looked for " + path + ")");
            }
            return new TextMazeLoader(id, new String(in.readAllBytes(), StandardCharsets.UTF_8), pathFinder);
        } catch (IOException e) {
            throw new InvalidMazeException("Cannot read maze '" + id + "': " + e.getMessage());
        }
    }

    /**
     * Creates a loader for a maze file on disk.
     *
     * @param file       path of the maze file
     * @param pathFinder shared BFS
     * @return a loader ready to call {@link #load()}
     * @throws InvalidMazeException if the file cannot be read
     */
    public static TextMazeLoader fromFile(Path file, PathFinder pathFinder) {
        try {
            return new TextMazeLoader(file.getFileName().toString(), Files.readString(file), pathFinder);
        } catch (IOException e) {
            throw new InvalidMazeException("Cannot read maze file " + file + ": " + e.getMessage());
        }
    }

    /**
     * Parses and validates the text.
     *
     * @return a validated maze
     * @throws InvalidMazeException on bad size, ragged rows, unknown characters, a wrong number of
     *         entrances or exits, an unpaired loophole, or an exit the hero cannot reach by walking
     *         and jumping through loopholes (walls and wells block)
     */
    @Override
    public Maze load() {
        List<String> rows = text.lines().toList();   // one trailing newline is ignored; other blank lines stay
        int height = rows.size();
        int width = rows.isEmpty() ? 0 : rows.get(0).length();
        requireSize("width", width);
        requireSize("height", height);
        for (int y = 0; y < height; y++) {
            if (rows.get(y).length() != width) {
                throw error("row " + y + " has length " + rows.get(y).length() + ", expected " + width);
            }
        }

        CellType[][] grid = new CellType[height][width];
        List<Position> entrances = new ArrayList<>();
        List<Position> exits = new ArrayList<>();
        Map<Character, List<Position>> loopholes = new TreeMap<>();

        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                char c = rows.get(y).charAt(x);
                Position p = new Position(x, y);
                switch (c) {
                    case '#' -> grid[y][x] = CellType.WALL;
                    case '.' -> grid[y][x] = CellType.FLOOR;
                    case 'S' -> { grid[y][x] = CellType.ENTRANCE; entrances.add(p); }
                    case 'E' -> { grid[y][x] = CellType.EXIT; exits.add(p); }
                    case 'W' -> grid[y][x] = CellType.WELL;
                    default -> {
                        if (c < '1' || c > '9') {
                            throw error("illegal character '" + c + "' at (" + x + "," + y + ")");
                        }
                        grid[y][x] = CellType.LOOPHOLE;
                        loopholes.computeIfAbsent(c, k -> new ArrayList<>()).add(p);
                    }
                }
            }
        }

        if (entrances.size() != 1) {
            throw error("expected exactly one entrance 'S', found " + entrances.size());
        }
        if (exits.isEmpty()) {
            throw error("expected at least one exit 'E', found none");
        }

        Map<Position, Position> partners = new HashMap<>();
        for (Map.Entry<Character, List<Position>> e : loopholes.entrySet()) {
            List<Position> pair = e.getValue();
            if (pair.size() != 2) {
                throw error("loophole '" + e.getKey() + "' appears " + pair.size() + " times, expected exactly 2");
            }
            partners.put(pair.get(0), pair.get(1));
            partners.put(pair.get(1), pair.get(0));
        }

        Maze maze = new Maze(grid, partners);
        Set<Position> starts = reachableStarts(maze, entrances.get(0), partners);
        for (Position exit : exits) {
            boolean reachable = starts.stream().anyMatch(s -> canWalk(maze, s, exit));
            if (!reachable) {
                throw error("exit at (" + exit.x() + "," + exit.y()
                        + ") is not reachable from the entrance, even using loopholes (walls and wells block)");
            }
        }
        return maze;
    }

    /**
     * Every position the hero can be standing on at the start of a walk: the entrance, plus the
     * partner of every loophole cell reachable on foot from an earlier start point.
     */
    private Set<Position> reachableStarts(Maze maze, Position entrance, Map<Position, Position> partners) {
        Set<Position> starts = new LinkedHashSet<>();
        Deque<Position> pending = new ArrayDeque<>();
        starts.add(entrance);
        pending.add(entrance);
        while (!pending.isEmpty()) {
            Position s = pending.poll();
            for (Map.Entry<Position, Position> e : partners.entrySet()) {
                Position loophole = e.getKey();
                Position arrival = e.getValue();
                if (!loophole.equals(s) && !starts.contains(arrival) && canWalk(maze, s, loophole)) {
                    starts.add(arrival);
                    pending.add(arrival);
                }
            }
        }
        return starts;
    }

    /** Walk on FLOOR, ENTRANCE and EXIT only. The goal itself may be any cell, such as a loophole. */
    private boolean canWalk(Maze maze, Position from, Position to) {
        return pathFinder.findPath(from, to, p -> maze.isInside(p) && isSafeToWalk(maze.cellAt(p)))
                .isPresent();
    }

    private static boolean isSafeToWalk(CellType type) {
        return type == CellType.FLOOR || type == CellType.ENTRANCE || type == CellType.EXIT;
    }

    private void requireSize(String what, int value) {
        if (value < MIN_SIZE || value > MAX_SIZE) {
            throw error(what + " is " + value + ", must be between " + MIN_SIZE + " and " + MAX_SIZE);
        }
    }

    private InvalidMazeException error(String message) {
        return new InvalidMazeException(name + ": " + message);
    }
}
