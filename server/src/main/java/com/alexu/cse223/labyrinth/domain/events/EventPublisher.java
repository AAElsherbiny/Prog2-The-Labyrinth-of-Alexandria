package com.alexu.cse223.labyrinth.domain.events;

/**
 * The only thing the engine knows about observers. The engine publishes events here
 * and never references the HUD, so adding a new observer needs no engine change.
 */
public interface EventPublisher {

    /**
     * Registers an observer to receive all later events. Subscribing the same
     * observer twice has no effect.
     *
     * @param observer the observer to add
     * @throws NullPointerException if {@code observer} is null
     */
    void subscribe(GameObserver observer);

    /**
     * Stops an observer from receiving further events. Unsubscribing an observer
     * that is not subscribed has no effect.
     *
     * @param observer the observer to remove
     */
    void unsubscribe(GameObserver observer);

    /**
     * Delivers an event to every subscribed observer, in subscription order.
     * An observer that throws does not stop the others or the game.
     *
     * @param event the event to deliver
     * @throws NullPointerException if {@code event} is null
     */
    void publish(DomainEvent event);
}
