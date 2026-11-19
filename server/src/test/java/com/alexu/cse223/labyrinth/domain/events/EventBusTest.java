package com.alexu.cse223.labyrinth.domain.events;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class EventBusTest {

    private final EventBus bus = new EventBus();

    @Test
    void observerReceivesLifeLost() {
        RecordingObserver obs = new RecordingObserver();
        bus.subscribe(obs);
        LifeLost event = new LifeLost(3, 2);
        bus.publish(event);
        assertEquals(List.of(event), obs.received);
    }

    @Test
    void observerReceivesGameEnded() {
        RecordingObserver obs = new RecordingObserver();
        bus.subscribe(obs);
        GameEnded event = new GameEnded(10, GameOutcome.WON);
        bus.publish(event);
        assertEquals(List.of(event), obs.received);
    }

    @Test
    void twoObserversBothReceiveInSubscriptionOrder() {
        List<String> order = new ArrayList<>();
        bus.subscribe(e -> order.add("first"));
        bus.subscribe(e -> order.add("second"));
        bus.publish(new LifeLost(1, 2));
        assertEquals(List.of("first", "second"), order);
    }

    @Test
    void unsubscribedObserverReceivesNothingMore() {
        RecordingObserver obs = new RecordingObserver();
        bus.subscribe(obs);
        bus.publish(new LifeLost(1, 2));
        bus.unsubscribe(obs);
        bus.publish(new LifeLost(2, 1));
        assertEquals(1, obs.received.size());
    }

    @Test
    void publishingWithNoObserversDoesNothing() {
        assertDoesNotThrow(() -> bus.publish(new LifeLost(1, 2)));
    }

    @Test
    void throwingObserverDoesNotStopTheOthers() {
        RecordingObserver after = new RecordingObserver();
        bus.subscribe(e -> { throw new IllegalStateException("broken observer"); });
        bus.subscribe(after);
        assertDoesNotThrow(() -> bus.publish(new LifeLost(1, 2)));
        assertEquals(1, after.received.size());
    }

    @Test
    void subscribingTheSameObserverTwiceDeliversOnce() {
        RecordingObserver obs = new RecordingObserver();
        bus.subscribe(obs);
        bus.subscribe(obs);
        bus.publish(new LifeLost(1, 2));
        assertEquals(1, obs.received.size());
    }

    @Test
    void unsubscribingUnknownObserverIsHarmless() {
        assertDoesNotThrow(() -> bus.unsubscribe(new RecordingObserver()));
    }

    @Test
    void nullsAreRejected() {
        assertThrows(NullPointerException.class, () -> bus.subscribe(null));
        assertThrows(NullPointerException.class, () -> bus.publish(null));
    }

    @Test
    void oneBusDoesNotLeakEventsIntoAnother() {
        EventBus other = new EventBus();
        RecordingObserver obs = new RecordingObserver();
        other.subscribe(obs);
        bus.publish(new LifeLost(1, 2));
        assertTrue(obs.received.isEmpty());
    }
}
