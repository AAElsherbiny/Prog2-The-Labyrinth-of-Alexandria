package com.alexu.cse223.labyrinth.domain.events;

/**
 * Something that wants to hear about game events, such as the HUD projector or an event log.
 */
public interface GameObserver {

    /**
     * Called once for every event published on the bus this observer is subscribed to.
     * Implementations should return quickly and must not call back into the engine.
     *
     * @param event the event that happened, never null
     */
    void onEvent(DomainEvent event);
}
