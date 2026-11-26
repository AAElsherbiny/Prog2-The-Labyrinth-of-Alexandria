package com.alexu.cse223.labyrinth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

import com.alexu.cse223.labyrinth.adapter.UnknownMazeException;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException;
import com.alexu.cse223.labyrinth.facade.GameNotFoundException;
import org.junit.jupiter.api.Test;

/** Checks the day-1 exceptions: their messages and that they keep the Milestone 1 types. */
class Day1ExceptionsTest {

    @Test
    void illegalMoveIsStillAnIllegalArgumentException() {
        IllegalMoveException e = new IllegalMoveException(new Position(-1, 2));
        assertInstanceOf(IllegalArgumentException.class, e);
        assertEquals("Illegal move to Position[x=-1, y=2]: wall or outside the maze", e.getMessage());
    }

    @Test
    void gameFinishedIsStillAnIllegalStateException() {
        GameFinishedException e = new GameFinishedException("g1", GameOutcome.WON);
        assertInstanceOf(IllegalStateException.class, e);
        assertEquals("Game g1 is already WON", e.getMessage());
    }

    @Test
    void lookupExceptionsNameTheMissingId() {
        assertEquals("No game with id g9", new GameNotFoundException("g9").getMessage());
        assertEquals("No maze with id nope", new UnknownMazeException("nope").getMessage());
        assertEquals("No level with id SUPERHARD", new UnknownLevelException("SUPERHARD").getMessage());
    }
}
