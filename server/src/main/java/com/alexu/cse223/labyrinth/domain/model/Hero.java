package com.alexu.cse223.labyrinth.domain.model;

import java.util.Objects;

/** The player's explorer: a position and a life counter capped at MAX_LIVES. */
public class Hero {
    public static final int START_LIVES = 3;
    public static final int MAX_LIVES = 5;
    public static final int VISION_RADIUS = 3;

    private Position position;
    private int lives = START_LIVES;

    /** @param start the cell the hero begins on (normally the maze entrance) */
    public Hero(Position start) {
        this.position = Objects.requireNonNull(start);
    }

    /** @return the hero's current cell */
    public Position position() { return position; }

    /** Teleports the hero without any rule checks; the engine decides legality. */
    public void moveTo(Position target) { this.position = Objects.requireNonNull(target); }

    /** @return remaining lives, between 0 and MAX_LIVES */
    public int lives() { return lives; }

    /** @return true while at least one life remains */
    public boolean isAlive() { return lives > 0; }

    /** @return vision radius */
    public int visionRadius() { return DEFAULT_VISION_RADIUS; }

    /** Removes one life; does nothing below zero. */
    public void loseLife() { if (lives > 0) lives--; }

    /**
     * Adds one life unless the cap is reached.
     * @return true if a life was added, false if the hero already had MAX_LIVES
     */
    public boolean gainLife() {
        if (lives >= MAX_LIVES) return false;
        lives++;
        return true;
    }
}