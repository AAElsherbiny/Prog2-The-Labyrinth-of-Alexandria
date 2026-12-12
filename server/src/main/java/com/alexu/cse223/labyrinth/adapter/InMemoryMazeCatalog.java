package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * A {@link MazeCatalog} that keeps its mazes in memory.
 *
 * <p>Each maze is registered with a {@link MazeSource}. The source is read once, when the maze is
 * registered, and the result is shared by every game: a {@link Maze} is immutable, so sharing is
 * safe. Reading at registration also means a broken maze file stops the server at start-up and
 * not in the middle of the first request.
 *
 * <p>Register every maze before the first game starts. After that the catalogue is only read, so
 * it needs no locking.
 *
 * <p>Owner: B.
 */
public class InMemoryMazeCatalog implements MazeCatalog {

    /** Creates an empty catalogue; add mazes with {@code register}. */
    public InMemoryMazeCatalog() {
    }

    private record Entry(String name, Maze maze) {
    }

    private final Map<String, Entry> entries = new LinkedHashMap<>();

    /**
     * Registers a maze under an id.
     *
     * @param id     the id clients use to start a game on this maze, non-blank and unused
     * @param name   a display name
     * @param source reads the maze; called exactly once, right now
     * @return this catalogue, for chaining
     * @throws NullPointerException     if any argument is null
     * @throws IllegalArgumentException if {@code id} is blank or already registered
     * @throws InvalidMazeException     if the source reports an invalid maze (propagated)
     */
    public InMemoryMazeCatalog register(String id, String name, MazeSource source) {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(name, "name");
        Objects.requireNonNull(source, "source");
        if (id.isBlank()) {
            throw new IllegalArgumentException("Maze id must not be blank");
        }
        if (entries.containsKey(id)) {
            throw new IllegalArgumentException("Maze id already registered: " + id);
        }
        entries.put(id, new Entry(name, source.load()));
        return this;
    }

    /**
     * Creates a catalogue holding the mazes that ship with the game, read from
     * {@code src/main/resources/mazes/}.
     *
     * @param pathFinder the path search the text loader uses to check that every exit is
     *                   reachable, never null
     * @return a catalogue with {@code entrance-hall}, {@code kom-el-shoqafa},
     *         {@code portus-magnus} and {@code qaitbay-fortress}, in that order; story mode gives
     *         chapter i the i-th maze
     * @throws NullPointerException if {@code pathFinder} is null
     * @throws InvalidMazeException if a shipped maze file is missing or invalid
     */
    public static InMemoryMazeCatalog withShippedMazes(PathFinder pathFinder) {
        Objects.requireNonNull(pathFinder, "pathFinder");
        return new InMemoryMazeCatalog()
                .register("entrance-hall", "Entrance Hall",
                        TextMazeLoader.fromClasspath("entrance-hall", pathFinder))
                .register("kom-el-shoqafa", "Kom El-Shoqafa",
                        TextMazeLoader.fromClasspath("kom-el-shoqafa", pathFinder))
                .register("portus-magnus", "Portus Magnus",
                        TextMazeLoader.fromClasspath("portus-magnus", pathFinder))
                .register("qaitbay-fortress", "Qaitbay Fortress",
                        TextMazeLoader.fromClasspath("qaitbay-fortress", pathFinder));
    }

    /**
     * Lists every registered maze, in registration order.
     *
     * @return a new list of summaries; empty if nothing is registered
     */
    @Override
    public List<MazeSummary> list() {
        List<MazeSummary> summaries = new ArrayList<>(entries.size());
        for (Map.Entry<String, Entry> e : entries.entrySet()) {
            Maze maze = e.getValue().maze();
            summaries.add(new MazeSummary(e.getKey(), e.getValue().name(), maze.width(), maze.height()));
        }
        return summaries;
    }

    /**
     * Returns the maze with the given id. Every call returns the same shared instance.
     *
     * @param mazeId the id from {@link #list()}; may be null, which counts as unknown
     * @return the maze, never null
     * @throws UnknownMazeException if no maze has this id
     */
    @Override
    public Maze load(String mazeId) {
        Entry entry = mazeId == null ? null : entries.get(mazeId);
        if (entry == null) {
            throw new UnknownMazeException(mazeId);
        }
        return entry.maze();
    }
}