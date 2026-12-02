package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;

import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Map;

/**
 * it turns the domain's shape into the API's shape, so neither side has to change for the other.
 * Adapter that turns domain events into the {@link EventDto}s the API returns.
 * LifeLost(turn=2, livesRemaining=2)->EventDto(type="LifeLost", turn=2, details={"livesRemaining": 2})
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
        String type = event.getClass().getSimpleName();   // the class name as text without the package, e.g. "HeroMoved" 

        Map<String, Object> details = switch (event) {  // a set of name → value pairs: "livesRemaining" → 2
            case HeroMoved moved -> Map.of("from", toDto(moved.from()), "to", toDto(moved.to()));
            case TeleportedThroughLoophole jump -> Map.of("from", toDto(jump.from()), "to", toDto(jump.to()));
            case LifeLost lost -> Map.of("livesRemaining", lost.livesRemaining());
            case GemCollected gem -> Map.of("position", toDto(gem.position()), "livesAfter", gem.livesAfter());
            case GameEnded ended -> Map.of("outcome", ended.outcome().name());
        };

        return new EventDto(type, event.turn(), details);
    }

    /** Converts a domain position to a DTO position. */
    private static PositionDto toDto(Position p) {
        return new PositionDto(p.x(), p.y());
    }
}
