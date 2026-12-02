package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import org.junit.jupiter.api.Test;

class TurnEventLogTest {

    private final TurnEventLog log = new TurnEventLog();

    @Test
    void startsEmpty() {
        assertTrue(log.drain().isEmpty());
    }

    @Test
    void drainReturnsTheEventsInOrder() {
        DomainEvent moved = new HeroMoved(1, new Position(0, 0), new Position(1, 0));
        DomainEvent lost = new LifeLost(1, 2);
        log.onEvent(moved);
        log.onEvent(lost);
        assertEquals(List.of(moved, lost), log.drain());
    }

    @Test
    void drainEmptiesTheLogForTheNextTurn() {
        log.onEvent(new LifeLost(1, 2));
        log.drain();
        assertTrue(log.drain().isEmpty());
    }
}