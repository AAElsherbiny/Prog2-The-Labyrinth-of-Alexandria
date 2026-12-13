package com.alexu.cse223.labyrinth.domain.events;

/**
 * Something that happened in a game. Events are immutable facts that the engine
 * announces; observers decide what to do with them.
 *
 * <p>The interface is sealed so an observer can use an exhaustive {@code switch}:
 * adding an event later makes the compiler point at every observer that needs updating.
 */
public sealed interface DomainEvent
        permits HeroMoved, LifeLost, GemCollected, TeleportedThroughLoophole, GameEnded {

    /**
     * The turn number in which the event happened.
     *
     * @return the turn number, counted from 1
     */
    int turn();
}
