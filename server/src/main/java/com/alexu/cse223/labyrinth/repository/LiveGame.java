package com.alexu.cse223.labyrinth.repository;

import com.alexu.cse223.labyrinth.adapter.HudProjector;
import com.alexu.cse223.labyrinth.adapter.TurnEventLog;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import java.util.Objects;

/**
 * Everything that belongs to one running game, kept together in the repository.
 *
 * <p>Each game has its own event bus, engine and observers, so games never see each other's
 * events. {@code mazeId} and {@code playerName} are kept so the game can be restarted.
 *
 * <p>Owner: A.
 *
 * @param mazeId     id of the maze in the catalogue
 * @param playerName the player's name
 * @param session    the game's state
 * @param engine     plays turns and publishes to {@code bus}
 * @param bus        this game's event bus
 * @param hud        observer holding the HUD values
 * @param log        observer collecting the current turn's events
 */
public record LiveGame(
        String mazeId,
        String playerName,
        GameSession session,
        TurnEngine engine,
        EventBus bus,
        HudProjector hud,
        TurnEventLog log) {

    /**
     * Checks that no part is null.
     *
     * @throws NullPointerException if any component is null
     */
    public LiveGame {
        Objects.requireNonNull(mazeId, "mazeId");
        Objects.requireNonNull(playerName, "playerName");
        Objects.requireNonNull(session, "session");
        Objects.requireNonNull(engine, "engine");
        Objects.requireNonNull(bus, "bus");
        Objects.requireNonNull(hud, "hud");
        Objects.requireNonNull(log, "log");
    }

    /**
     * Returns the game's id, taken from the session.
     *
     * @return the game id
     */
    public String id() {
        return session.getGameId();
    }
}
