package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import org.junit.jupiter.api.Test;

class ExplorationTrackerTest {

    /** A 10 by 10 room, entrance at (2,2) so its surroundings do not touch the border. */
    private static final Maze ROOM = TestMazes.parse(
            "..........",
            "..........",
            "..S.......",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            ".........E");

    private final GameSession session =
            new GameSession("g1", ROOM, new Hero(ROOM.entrance()), List.of(), 1L, "EASY");

    @Test
    void revealsTheCellsAroundTheStartingPositionWhenCreated() {
        new ExplorationTracker(session, 2);

        assertEquals(13, session.getExplored().size());
        assertTrue(session.getExplored().contains(new Position(0, 2)));
        assertTrue(session.getExplored().contains(new Position(4, 2)));
        assertFalse(session.getExplored().contains(new Position(0, 0)));
        assertFalse(session.getExplored().contains(new Position(4, 4)));
        assertFalse(session.getExplored().contains(new Position(5, 4)));
    }

    @Test
    void heroMovedRevealsTheCellsAroundTheNewCell() {
        ExplorationTracker tracker = new ExplorationTracker(session, 1);

        tracker.onEvent(new HeroMoved(1, new Position(2, 2), new Position(7, 7)));

        assertTrue(session.getExplored().contains(new Position(6, 7)));
        assertTrue(session.getExplored().contains(new Position(8, 7)));
        assertFalse(session.getExplored().contains(new Position(9, 9)));
    }

    @Test
    void teleportRevealsTheCellsAroundTheArrivalLoophole() {
        ExplorationTracker tracker = new ExplorationTracker(session, 1);

        tracker.onEvent(new TeleportedThroughLoophole(3, new Position(3, 2), new Position(8, 3)));

        assertTrue(session.getExplored().contains(new Position(7, 3)));
        assertTrue(session.getExplored().contains(new Position(9, 3)));
        assertFalse(session.getExplored().contains(new Position(6, 2)));
    }

    @Test
    void lifeLostRevealsTheEntranceNotTheHeroPositionInTheSession() {
        ExplorationTracker tracker = new ExplorationTracker(session, 1);
        session.getExplored().clear();
        session.getHero().moveTo(new Position(8, 8)); // where the session says she is when events arrive

        tracker.onEvent(new LifeLost(5, 2));

        assertTrue(session.getExplored().contains(new Position(2, 2)));
        assertTrue(session.getExplored().contains(new Position(3, 2)));
        assertFalse(session.getExplored().contains(new Position(8, 8)));
    }

    @Test
    void eventsThatDoNotMoveTheHeroAddNothing() {
        ExplorationTracker tracker = new ExplorationTracker(session, 1);
        int before = session.getExplored().size();

        tracker.onEvent(new GemCollected(2, new Position(3, 3), 4));
        tracker.onEvent(new GameEnded(9, GameOutcome.WON));

        assertEquals(before, session.getExplored().size());
    }

    @Test
    void exploredCellsAccumulateAndNeverLeaveTheMaze() {
        Maze corner = TestMazes.parse("S.....", "......", "......", "......", "......", ".....E");
        GameSession cornerSession = new GameSession("g2", corner, new Hero(corner.entrance()), List.of(), 1L, "EASY");
        ExplorationTracker tracker = new ExplorationTracker(cornerSession, 3);

        tracker.onEvent(new HeroMoved(1, new Position(0, 0), new Position(5, 5)));

        assertTrue(cornerSession.getExplored().contains(new Position(0, 0)));
        assertTrue(cornerSession.getExplored().contains(new Position(5, 5)));
        assertTrue(cornerSession.getExplored().stream().allMatch(corner::isInside));
    }

    @Test
    void worksWhenPluggedIntoARealEngineAndBus() {
        Maze room = TestMazes.parse(
                "S.....",
                "......",
                "......",
                "......",
                "......",
                ".....E");
        GameSession live = new GameSession("g3", room, new Hero(room.entrance()), List.of(), 1L, "EASY");
        EventBus bus = new EventBus();
        bus.subscribe(new ExplorationTracker(live, 1));
        TurnEngine engine = new TurnEngine(bus, new GemSpawner(0.0, 0));

        engine.playTurn(live, Direction.RIGHT);

        assertTrue(live.getExplored().contains(new Position(2, 0)));
        assertFalse(live.getExplored().contains(new Position(3, 0)));
    }

    @Test
    void rejectsBadArguments() {
        assertThrows(NullPointerException.class, () -> new ExplorationTracker(null, 1));
        assertThrows(IllegalArgumentException.class, () -> new ExplorationTracker(session, -1));
    }
}