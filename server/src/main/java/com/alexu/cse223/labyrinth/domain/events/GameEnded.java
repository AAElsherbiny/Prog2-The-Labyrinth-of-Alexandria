package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;

/**
 * The game finished. No further moves are accepted after this event.
 *
 * @param turn    the turn in which the game ended
 * @param outcome whether the hero won or lost
 */
public record GameEnded(int turn, GameOutcome outcome) implements DomainEvent {
}
