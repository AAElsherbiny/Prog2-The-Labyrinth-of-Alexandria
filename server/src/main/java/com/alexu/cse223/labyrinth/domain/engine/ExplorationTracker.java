package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;

/**
 * Observer that records which cells the hero has seen, in the session's explored set. Replaces
 * {@code TurnEngine.revealAround}, so the engine stays free of fog-of-war logic (decision F7).
 *
 * <p>Owner: B. Day-1 stub: the bodies are filled in during the week.
 */
public class ExplorationTracker implements GameObserver {

    /**
     * Creates a tracker for one game and reveals the cells around the hero's starting position.
     *
     * @param session the game whose explored set is updated
     * @param radius  the vision radius; the same value as the {@link VisibilityPolicy}'s
     */
    public ExplorationTracker(GameSession session, int radius) {
        throw new UnsupportedOperationException("TODO B: ExplorationTracker constructor");
    }

    /**
     * Adds the cells around the hero to the explored set after any event that moves the hero
     * ({@code HeroMoved}, {@code TeleportedThroughLoophole}, {@code LifeLost}). Other events are
     * ignored.
     *
     * @param event the published event
     */
    @Override
    public void onEvent(DomainEvent event) {
        throw new UnsupportedOperationException("TODO B: ExplorationTracker.onEvent");
    }
}
