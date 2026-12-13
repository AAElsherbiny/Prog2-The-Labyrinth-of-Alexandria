package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * Observer that records which cells the hero has seen, in the session's explored set. Replaces
 * {@code TurnEngine.revealAround}, so the engine stays free of fog-of-war logic (decision F7).
 *
 * <p>It works from the events only. The engine publishes its events after the whole turn has been
 * played, so reading the hero's position from the session would show only the final cell. Each
 * event carries the cell it is about, so the tracker reveals around every cell the hero stood on:
 * the cell she stepped onto, the loophole she arrived from, and the entrance she was sent back
 * to.
 *
 * <p>Owner: B.
 */
public class ExplorationTracker implements GameObserver {

    private final GameSession session;
    private final int radius;

    /**
     * Creates a tracker for one game and reveals the cells around the hero's starting position.
     *
     * @param session the game whose explored set is updated, never null
     * @param radius  the vision radius; the same value as the {@link VisibilityPolicy}'s; not
     *                negative
     * @throws NullPointerException     if {@code session} is null
     * @throws IllegalArgumentException if {@code radius} is negative
     */
    public ExplorationTracker(GameSession session, int radius) {
        this.session = Objects.requireNonNull(session, "session");
        if (radius < 0) {
            throw new IllegalArgumentException("radius must not be negative: " + radius);
        }
        this.radius = radius;
        reveal(session.getHero().position());
    }

    /**
     * Adds the cells around the hero to the explored set after any event that moves the hero
     * ({@code HeroMoved}, {@code TeleportedThroughLoophole}, {@code LifeLost}). The other events
     * leave the hero where she is and are ignored.
     *
     * @param event the published event, never null
     * @throws NullPointerException if {@code event} is null
     */
    @Override
    public void onEvent(DomainEvent event) {
        switch (event) {
            case HeroMoved moved -> reveal(moved.to());
            case TeleportedThroughLoophole teleported -> reveal(teleported.to());
            case LifeLost lost -> reveal(session.getMaze().entrance());
            case GemCollected collected -> { /* the hero did not move */ }
            case GameEnded ended -> { /* the hero did not move */ }
        }
    }

    private void reveal(Position center) {
        Maze maze = session.getMaze();
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dy = -radius; dy <= radius; dy++) {
                Position candidate = new Position(center.x() + dx, center.y() + dy);
                if (maze.isInside(candidate)
                        && VisibilityPolicy.isWithinSight(center, candidate, radius)) {
                    session.getExplored().add(candidate);
                }
            }
        }
    }
}