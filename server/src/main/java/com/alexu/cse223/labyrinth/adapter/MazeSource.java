package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Maze;

/** Anything that can produce a validated Maze, whatever its file format. */
public interface MazeSource {
    /**
     * Reads and validates a maze.
     *
     * @return a fully validated maze
     * @throws InvalidMazeException if the source is malformed or breaks a maze rule
     */
    Maze load();
}
