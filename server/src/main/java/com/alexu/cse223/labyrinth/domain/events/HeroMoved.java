package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * The hero moved one cell. Published for every accepted move, before the
 * effects of the new cell are applied. A rejected move publishes nothing.
 *
 * @param turn the turn in which the hero moved
 * @param from the cell the hero left
 * @param to   the cell the hero stepped onto
 */
public record HeroMoved(int turn, Position from, Position to) implements DomainEvent {

    /**
     * Checks that no position is null.
     *
     * @throws NullPointerException if {@code from} or {@code to} is null
     */
    public HeroMoved {
        Objects.requireNonNull(from, "from");
        Objects.requireNonNull(to, "to");
    }
}
