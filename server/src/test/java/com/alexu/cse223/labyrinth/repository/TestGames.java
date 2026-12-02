package com.alexu.cse223.labyrinth.repository;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.alexu.cse223.labyrinth.adapter.HudProjector;
import com.alexu.cse223.labyrinth.adapter.TurnEventLog;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;

/** Builds throw-away LiveGame objects for repository tests. */
final class TestGames {

    private TestGames() {
    }

    static LiveGame game(String id) {
        GameSession session = mock(GameSession.class);       // a fake session...
        when(session.getGameId()).thenReturn(id);            // ...that answers this id
        return new LiveGame("entrance-hall", "Ali", session, mock(TurnEngine.class),
                new EventBus(), new HudProjector(new Position(1, 1), List.of(new Position(6, 1)), "EASY"),
                new TurnEventLog());
    }
}