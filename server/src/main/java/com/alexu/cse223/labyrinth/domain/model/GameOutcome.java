package com.alexu.cse223.labyrinth.domain.model;

/**
 * How a finished game ended. A game that has not ended has no outcome yet.
 */
public enum GameOutcome {

    /** The hero stepped onto an EXIT cell. */
    WON,

    /** The hero's lives reached zero. */
    LOST
}
