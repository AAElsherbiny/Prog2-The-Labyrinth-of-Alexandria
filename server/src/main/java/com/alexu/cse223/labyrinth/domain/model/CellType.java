package com.alexu.cse223.labyrinth.domain.model;

/** The six kinds of terrain; every maze cell is exactly one of them. */
public enum CellType {
    /** Solid rock: neither the hero nor an enemy can enter. */
    WALL,
    /** Open ground: the only cells enemies stand on and gems appear on. */
    FLOOR,
    /** Where the hero starts and returns to after losing a life. */
    ENTRANCE,
    /** A way out: stepping on it wins the game. */
    EXIT,
    /** A shaft: stepping on it costs a life. */
    WELL,
    /** A collapsed passage: stepping on it moves the hero to the paired loophole. */
    LOOPHOLE
}