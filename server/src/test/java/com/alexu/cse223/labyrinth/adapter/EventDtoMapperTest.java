package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Position;
import org.junit.jupiter.api.Test;

class EventDtoMapperTest {

    private final EventDtoMapper mapper = new EventDtoMapper();

    @Test
    void heroMoved() {
        EventDto dto = mapper.toDto(new HeroMoved(4, new Position(1, 1), new Position(2, 1)));
        assertEquals("HeroMoved", dto.type());
        assertEquals(4, dto.turn());
        assertEquals(new PositionDto(1, 1), dto.details().get("from"));
        assertEquals(new PositionDto(2, 1), dto.details().get("to"));
    }

    @Test
    void teleported() {
        EventDto dto = mapper.toDto(new TeleportedThroughLoophole(5, new Position(0, 2), new Position(4, 2)));
        assertEquals("TeleportedThroughLoophole", dto.type());
        assertEquals(new PositionDto(4, 2), dto.details().get("to"));
    }

    @Test
    void lifeLost() {
        EventDto dto = mapper.toDto(new LifeLost(2, 2));
        assertEquals("LifeLost", dto.type());
        assertEquals(2, dto.details().get("livesRemaining"));
    }

    @Test
    void gemCollected() {
        EventDto dto = mapper.toDto(new GemCollected(3, new Position(2, 2), 4));
        assertEquals("GemCollected", dto.type());
        assertEquals(new PositionDto(2, 2), dto.details().get("position"));
        assertEquals(4, dto.details().get("livesAfter"));
    }

    @Test
    void gameEnded() {
        EventDto dto = mapper.toDto(new GameEnded(9, GameOutcome.WON));
        assertEquals("GameEnded", dto.type());
        assertEquals("WON", dto.details().get("outcome"));
    }
}