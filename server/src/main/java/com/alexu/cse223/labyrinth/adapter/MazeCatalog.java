package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Maze;
import java.util.List;

/**
 * The mazes that ship with the game, loadable by id (spec 2.1).
 *
 * <p>Each entry is backed by a {@link MazeSource}, so the file format behind a maze can change
 * without changing the catalogue's users.
 *
 * <p>Owner: B.
 */
public interface MazeCatalog {

    /**
     * Lists every available maze.
     *
     * @return the summaries, in a stable order; never null
     */
    List<MazeSummary> list();

    /**
     * Returns the maze with the given id. A maze is immutable, so the same instance may be shared
     * between games.
     *
     * @param mazeId the id from {@link #list()}
     * @return the maze, never null
     * @throws UnknownMazeException if no maze has this id
     */
    Maze load(String mazeId);
}
