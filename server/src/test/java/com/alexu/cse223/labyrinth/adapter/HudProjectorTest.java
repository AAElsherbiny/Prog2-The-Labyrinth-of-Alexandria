package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import org.junit.jupiter.api.Test;

class HudProjectorTest {

    // A pretend maze: entrance top-left, one exit to the east
    private final Position entrance = new Position(1, 1);
    private final Position exit = new Position(6, 1);
    private final HudProjector hud = new HudProjector(entrance, List.of(exit), "EASY");

    @Test
    void startsWithThreeLivesOnTheEntrance() {
        HudDto view = hud.currentHud();
        assertEquals(3, view.lives());
        assertEquals(new PositionDto(1, 1), view.position());
        assertEquals(0, view.turn());
        assertEquals("RUNNING", view.status());
        assertEquals("E", view.bearing());      // the exit is straight to the east
    }

    @Test
    void heroMovedUpdatesPositionAndTurn() {
        hud.onEvent(new HeroMoved(1, entrance, new Position(2, 1)));
        assertEquals(new PositionDto(2, 1), hud.currentHud().position());
        assertEquals(1, hud.currentHud().turn());
    }

    @Test
    void teleportMovesTheHeroToThePartner() {
        hud.onEvent(new TeleportedThroughLoophole(4, new Position(3, 3), new Position(6, 5)));
        assertEquals(new PositionDto(6, 5), hud.currentHud().position());
        assertEquals("N", hud.currentHud().bearing());   // (6,5) -> exit (6,1) is straight up
    }

    @Test
    void lifeLostSendsTheHeroBackToTheEntrance() {
        hud.onEvent(new HeroMoved(2, entrance, new Position(5, 4)));
        hud.onEvent(new LifeLost(2, 2));
        assertEquals(2, hud.currentHud().lives());
        assertEquals(new PositionDto(1, 1), hud.currentHud().position());
    }

    @Test
    void gemCollectedCountsTheGemAndCopiesTheLives() {
        hud.onEvent(new GemCollected(3, new Position(2, 2), 4));
        assertEquals(1, hud.currentHud().gemsCollected());
        assertEquals(4, hud.currentHud().lives());
    }

    @Test
    void gameEndedShowsTheOutcome() {
        hud.onEvent(new GameEnded(9, GameOutcome.WON));
        assertEquals("WON", hud.currentHud().status());
    }
}