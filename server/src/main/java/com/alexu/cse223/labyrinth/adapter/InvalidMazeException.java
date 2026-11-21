package com.alexu.cse223.labyrinth.adapter;

/** Thrown when a maze file is malformed or violates a maze rule (size, entrance, exit, loopholes, reachability). */
public class InvalidMazeException extends RuntimeException {
    public InvalidMazeException(String message) { super(message); }
}
