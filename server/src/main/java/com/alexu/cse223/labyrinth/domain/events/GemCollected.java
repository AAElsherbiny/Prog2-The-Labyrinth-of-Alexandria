package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * The hero picked up a gem and the gem disappeared. At the life cap the gem is
 * still collected but adds no life, so {@code livesAfter} stays the same.
 *
 * @param turn       the turn in which the gem was collected
 * @param position   the cell the gem was on
 * @param livesAfter the hero's lives after the pick-up, between 1 and the cap
 */
public record GemCollected(int turn, Position position, int livesAfter) implements DomainEvent {

    /**
     * Checks that the position is not null.
     *
     * @throws NullPointerException if {@code position} is null
     */
    public GemCollected {
        Objects.requireNonNull(position, "position");
    }
}
