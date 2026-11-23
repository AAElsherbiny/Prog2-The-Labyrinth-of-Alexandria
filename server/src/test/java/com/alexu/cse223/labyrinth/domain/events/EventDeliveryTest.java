package com.alexu.cse223.labyrinth.domain.events;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

class EventDeliveryTest {

    private static final Position A = new Position(1, 2);
    private static final Position B = new Position(3, 4);

    static Stream<DomainEvent> everyEventType() {
        return Stream.of(
                new HeroMoved(1, A, B),
                new LifeLost(2, 2),
                new GemCollected(3, B, 4),
                new TeleportedThroughLoophole(4, A, B),
                new GameEnded(5, GameOutcome.WON));
    }

    @ParameterizedTest
    @MethodSource("everyEventType")
    void everyObserverReceivesEveryEventType(DomainEvent event) {
        EventBus bus = new EventBus();
        List<DomainEvent> first = new ArrayList<>();
        List<DomainEvent> second = new ArrayList<>();
        bus.subscribe(first::add);
        bus.subscribe(second::add);

        bus.publish(event);

        assertEquals(List.of(event), first);
        assertEquals(List.of(event), second);
    }

    @Test
    void eventsKeepPublicationOrder() {
        EventBus bus = new EventBus();
        List<DomainEvent> received = new ArrayList<>();
        bus.subscribe(received::add);
        List<DomainEvent> published = everyEventType().toList();

        published.forEach(bus::publish);

        assertEquals(published, received);
    }

    @Test
    void exhaustiveSwitchCoversEveryEventType() {
        List<String> names = everyEventType().map(EventDeliveryTest::describe).toList();

        assertEquals(List.of("moved", "life", "gem", "teleport", "ended"), names);
    }

    @Test
    void eventsRejectNullPositions() {
        assertThrows(NullPointerException.class, () -> new HeroMoved(1, null, B));
        assertThrows(NullPointerException.class, () -> new HeroMoved(1, A, null));
        assertThrows(NullPointerException.class, () -> new GemCollected(1, null, 3));
        assertThrows(NullPointerException.class, () -> new TeleportedThroughLoophole(1, null, B));
        assertThrows(NullPointerException.class, () -> new TeleportedThroughLoophole(1, A, null));
    }

    @Test
    void turnIsReadableThroughTheInterface() {
        assertEquals(1, new HeroMoved(1, A, B).turn());
        assertEquals(3, new GemCollected(3, B, 4).turn());
        assertEquals(4, new TeleportedThroughLoophole(4, A, B).turn());
    }

    /** No default branch: adding an event makes this switch fail to compile. */
    private static String describe(DomainEvent event) {
        return switch (event) {
            case HeroMoved e -> "moved";
            case LifeLost e -> "life";
            case GemCollected e -> "gem";
            case TeleportedThroughLoophole e -> "teleport";
            case GameEnded e -> "ended";
        };
    }
}
