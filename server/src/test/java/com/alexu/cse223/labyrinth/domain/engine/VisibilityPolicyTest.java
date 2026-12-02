package com.alexu.cse223.labyrinth.domain.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import org.junit.jupiter.api.Test;

class VisibilityPolicyTest {

    /** A 10 by 10 room with the entrance in the top-left corner and an exit in the opposite one. */
    private static final Maze ROOM = TestMazes.parse(
            "S.........",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            "..........",
            ".........E");

    private final VisibilityPolicy policy = new VisibilityPolicy(3);

    private GameSession sessionWithHeroAt(Position heroPosition) {
        GameSession session = new GameSession("g1", ROOM, new Hero(ROOM.entrance()), List.of(), 1L, "EASY");
        session.getHero().moveTo(heroPosition);
        return session;
    }

    @Test
    void cellsWithinTheRadiusAreVisibleEvenWhenNotExplored() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));

        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(5, 5)));
        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(8, 5)));
        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(2, 2)));
    }

    @Test
    void theVisionAreaIsASquareSoCornersAreVisible() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));

        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(8, 8)));
        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(2, 8)));
    }

    @Test
    void aCellOneStepBeyondTheRadiusIsHidden() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));

        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(9, 5)));
        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(5, 9)));
        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(9, 9)));
    }

    @Test
    void aPreviouslyExploredCellOutsideTheRadiusIsExplored() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));
        session.getExplored().add(new Position(9, 9));

        assertEquals(CellVisibility.EXPLORED, policy.visibilityOf(session, new Position(9, 9)));
        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(9, 8)));
    }

    @Test
    void anExploredCellInsideTheRadiusIsStillVisible() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));
        session.getExplored().add(new Position(6, 6));

        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(6, 6)));
    }

    @Test
    void visibilityFollowsTheHero() {
        GameSession session = sessionWithHeroAt(new Position(1, 1));
        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(8, 8)));

        session.getHero().moveTo(new Position(8, 8));

        assertEquals(CellVisibility.VISIBLE, policy.visibilityOf(session, new Position(8, 8)));
    }

    @Test
    void radiusZeroShowsOnlyTheHeroCell() {
        VisibilityPolicy blind = new VisibilityPolicy(0);
        GameSession session = sessionWithHeroAt(new Position(5, 5));

        assertEquals(CellVisibility.VISIBLE, blind.visibilityOf(session, new Position(5, 5)));
        assertEquals(CellVisibility.HIDDEN, blind.visibilityOf(session, new Position(6, 5)));
    }

    @Test
    void aCellOffTheGridIsHidden() {
        GameSession session = sessionWithHeroAt(new Position(5, 5));

        assertEquals(CellVisibility.HIDDEN, policy.visibilityOf(session, new Position(-5, -5)));
    }

    @Test
    void reportsItsRadiusAndRejectsANegativeOne() {
        assertEquals(3, policy.radius());
        assertThrows(IllegalArgumentException.class, () -> new VisibilityPolicy(-1));
    }
}