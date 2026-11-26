package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;

/**
 * Observer that keeps the HUD values of one game up to date from its events alone. It never reads
 * the game session: the HUD is fed by events, not by polling (spec 2.4).
 *
 * <p>Owner: A. Day-1 stub: the bodies are filled in during the week.
 */
public class HudProjector implements GameObserver {

    /**
     * Creates the projector with the game's starting values: 3 lives, turn 0, no gems, hero on
     * the entrance.
     *
     * @param entrance the maze entrance; also where the hero returns after a life is lost
     * @param exits    the maze exits, used for the compass; at least one
     * @param level    the level id shown on the HUD
     */
    public HudProjector(Position entrance, List<Position> exits, String level) {
        throw new UnsupportedOperationException("TODO A: HudProjector constructor");
    }

    /**
     * Updates the stored HUD values from one event and recomputes the compass bearing.
     *
     * @param event any domain event; every type is handled
     */
    @Override
    public void onEvent(DomainEvent event) {
        throw new UnsupportedOperationException("TODO A: HudProjector.onEvent");
    }

    /**
     * Returns the HUD as it stands after the last event received.
     *
     * @return a new DTO
     */
    public HudDto currentHud() {
        throw new UnsupportedOperationException("TODO A: currentHud");
    }
}
