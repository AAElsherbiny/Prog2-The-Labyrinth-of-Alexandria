package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;

/**
 * Adapter that turns domain events into the {@link EventDto}s the API returns.
 *
 * <p>Owner: A. Day-1 stub: the body is filled in during the week.
 */
public class EventDtoMapper {

    /**
     * Creates a mapper. It holds no state, so one instance can serve every game.
     */
    public EventDtoMapper() {
        // stateless
    }

    /**
     * Converts one event.
     *
     * @param event any domain event; every type is handled
     * @return a DTO whose type is the event's simple class name and whose details hold the
     *         event's other fields
     */
    public EventDto toDto(DomainEvent event) {
        throw new UnsupportedOperationException("TODO A: EventDtoMapper.toDto");
    }
}
