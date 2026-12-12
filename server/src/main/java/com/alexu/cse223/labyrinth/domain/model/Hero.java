package com.alexu.cse223.labyrinth.domain.model;

import java.util.Objects;

/** The player's explorer: a position and a life counter capped at MAX_LIVES. */
public class Hero {
    /**
     * Lives a hero has at the start of a game.
     */
    public static final int START_LIVES = 3;
    /**
     * Most lives a hero can hold; gems add none beyond it.
     */
    public static final int MAX_LIVES = 5;

    private Position position;
    private int lives = START_LIVES;

    /**
     * Creates a hero with {@link #START_LIVES} lives.
     *
     * @param start the cell the hero begins on (normally the maze entrance)
     * @throws NullPointerException if {@code start} is null
     */
    public Hero(Position start) {
        this.position = Objects.requireNonNull(start);
    }

    /**
     * Returns where the hero stands.
     *
     * @return the hero's current cell
     */
    public Position position() { return position; }

    /**
     * Places the hero on a cell without any rule checks; the engine decides legality.
     *
     * @param target the new cell
     * @throws NullPointerException if {@code target} is null
     */
    public void moveTo(Position target) { this.position = Objects.requireNonNull(target); }

    /**
     * Returns how many lives are left.
     *
     * @return remaining lives, between 0 and MAX_LIVES
     */
    public int lives() { return lives; }

    /**
     * Tells whether the game can still go on for this hero.
     *
     * @return true while at least one life remains
     */
    public boolean isAlive() { return lives > 0; }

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