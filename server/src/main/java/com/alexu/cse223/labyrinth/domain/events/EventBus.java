package com.alexu.cse223.labyrinth.domain.events;

import java.util.Objects;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Default {@link EventPublisher}. Create one bus per game session, so one game's
 * HUD never receives another game's events.
 *
 * <p>Observers are notified in subscription order, so behaviour is deterministic.
 * The list is copy-on-write, so a REST thread subscribing in the middle of a turn
 * cannot corrupt the notification loop. If an observer throws, the error is logged
 * and the remaining observers still get the event.
 */
public class EventBus implements EventPublisher {

    /** Creates a bus with no observers. */
    public EventBus() {
    }

    private static final System.Logger LOG = System.getLogger(EventBus.class.getName());

    private final CopyOnWriteArrayList<GameObserver> observers = new CopyOnWriteArrayList<>();

    /** {@inheritDoc} */
    @Override
    public void subscribe(GameObserver observer) {
        Objects.requireNonNull(observer, "observer");
        observers.addIfAbsent(observer);
    }

    /** {@inheritDoc} */
    @Override
    public void unsubscribe(GameObserver observer) {
        observers.remove(observer);
    }

    /** {@inheritDoc} */
    @Override
    public void publish(DomainEvent event) {
        Objects.requireNonNull(event, "event");
        for (GameObserver observer : observers) {
            try {
                observer.onEvent(event);
            } catch (RuntimeException ex) {
                LOG.log(System.Logger.Level.ERROR, "Observer failed on " + event, ex);
            }
        }
    }
}
