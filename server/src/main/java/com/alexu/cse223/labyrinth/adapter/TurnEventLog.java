package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;
import java.util.List;

/**
 * Observer that collects the events of the current turn, so a move can return them
 * ("GameStateDto + events of the turn", spec 3.1).
 *
 * <p>Owner: A. Day-1 stub: the bodies are filled in during the week.
 */
public class TurnEventLog implements GameObserver {

    /**
     * Creates an empty log.
     */
    public TurnEventLog() {
        // nothing to set up yet
    }

    /**
     * Appends the event to the log.
     *
     * @param event the published event
     */
    @Override
    public void onEvent(DomainEvent event) {
        throw new UnsupportedOperationException("TODO A: TurnEventLog.onEvent");
    }

    /**
     * Returns the events collected since the last call and empties the log.
     *
     * @return the events in the order they were published; empty if none
     */
    public List<DomainEvent> drain() {
        throw new UnsupportedOperationException("TODO A: drain");
    }
}
