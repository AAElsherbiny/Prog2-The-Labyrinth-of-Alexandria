package com.alexu.cse223.labyrinth.domain.events;

/**
 * The hero lost one life, through an enemy contact or a well.
 *
 * @param turn           the turn in which the life was lost
 * @param livesRemaining lives left after the loss (0 means the game is lost)
 */
public record LifeLost(int turn, int livesRemaining) implements DomainEvent {
}
