package com.alexu.cse223.labyrinth.adapter;

/** Thrown when a maze file is malformed or violates a maze rule (size, entrance, exit, loopholes, reachability). */
public class InvalidMazeException extends RuntimeException {
    /**
     * Creates the exception.
     *
     * @param message which maze is invalid and which rule it breaks
     */
    public InvalidMazeException(String message) { super(message); }
}
