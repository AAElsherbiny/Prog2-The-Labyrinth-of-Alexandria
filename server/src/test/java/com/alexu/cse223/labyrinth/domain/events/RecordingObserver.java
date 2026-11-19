package com.alexu.cse223.labyrinth.domain.events;

import java.util.ArrayList;
import java.util.List;

/** Test observer that remembers every event it receives. */
class RecordingObserver implements GameObserver {

    final List<DomainEvent> received = new ArrayList<>();

    @Override
    public void onEvent(DomainEvent event) {
        received.add(event);
    }
}
