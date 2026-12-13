package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

public class PositionTest {

    private final Position origin = new Position(2, 2);

    @Test
    void moveUpDecreasesY() {
        assertEquals(new Position(2, 1), origin.move(Direction.UP));
    }

    @Test
    void moveDownIncreasesY() {
        assertEquals(new Position(2, 3), origin.move(Direction.DOWN));
    }

    @Test
    void moveLeftDecreasesX() {
        assertEquals(new Position(1, 2), origin.move(Direction.LEFT));
    }

    @Test
    void moveRightIncreasesX() {
        assertEquals(new Position(3, 2), origin.move(Direction.RIGHT));
    }

    @Test
    void moveDoesNotChangeTheOriginalPosition() {
        origin.move(Direction.UP);
        assertEquals(new Position(2, 2), origin);
    }

    @Test
    void manhattanDistanceAddsBothAxes() {
        assertEquals(7, new Position(0, 0).manhattanDistance(new Position(3, 4)));
    }

    @Test
    void manhattanDistanceIsSymmetric() {
        Position a = new Position(1, 5);
        Position b = new Position(4, 2);
        assertEquals(a.manhattanDistance(b), b.manhattanDistance(a));
    }

    @Test
    void manhattanDistanceToSelfIsZero() {
        assertEquals(0, origin.manhattanDistance(origin));
    }
}
