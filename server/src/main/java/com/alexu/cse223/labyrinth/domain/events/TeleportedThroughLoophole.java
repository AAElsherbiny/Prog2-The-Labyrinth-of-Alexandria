package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * The hero stepped onto a loophole and was moved to its partner. No life is
 * lost, and arriving at the partner does not trigger it again.
 *
 * @param turn the turn in which the teleport happened
 * @param from the loophole the hero stepped onto
 * @param to   the partner loophole where the hero arrived
 */
public record TeleportedThroughLoophole(int turn, Position from, Position to) implements DomainEvent {

    /**
     * Checks that no position is null.
     *
     * @throws NullPointerException if {@code from} or {@code to} is null
     */
    public TeleportedThroughLoophole {
        Objects.requireNonNull(from, "from");
        Objects.requireNonNull(to, "to");
    }
}
