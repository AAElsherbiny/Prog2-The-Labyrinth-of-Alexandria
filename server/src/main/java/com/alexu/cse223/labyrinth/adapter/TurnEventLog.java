package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;
import java.util.List;
import java.util.ArrayList;

/**
 * Observer that collects the events of the current turn, so a move can return them
 * ("GameStateDto + events of the turn", spec 3.1).
 */
public class TurnEventLog implements GameObserver {
    /** The events received since the last drain()"which make the list empty", in arrival order. */
    private final List<DomainEvent> events = new ArrayList<>();
    /**
     * Creates an empty log.
     */
    public TurnEventLog() {
        // the list above starts empty; nothing else to set up
    }

    /**
     * put the event at the end of the list.
     *
     * @param event the published event
     */
    @Override
    public void onEvent(DomainEvent event) {
        events.add(event);
    }

    /**
     * when the turn is over, return the events and empty the list for the next turn.
     *
     * @return the events in the order they were published; empty if none
     */
    public List<DomainEvent> drain() {
        List<DomainEvent> thisTurn = List.copyOf(events); //make a copy of the list so we can return it without exposing our own list
        events.clear(); //empty our own list for the next turn
        return thisTurn;
    }
}
