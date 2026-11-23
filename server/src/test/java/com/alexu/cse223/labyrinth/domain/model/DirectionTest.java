package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

public class DirectionTest {

    @Test
    void upPointsTowardsSmallerY() {
        assertEquals(0, Direction.UP.dx());
        assertEquals(-1, Direction.UP.dy());
    }

    @Test
    void downPointsTowardsLargerY() {
        assertEquals(0, Direction.DOWN.dx());
        assertEquals(1, Direction.DOWN.dy());
    }

    @Test
    void leftAndRightChangeOnlyX() {
        assertEquals(-1, Direction.LEFT.dx());
        assertEquals(0, Direction.LEFT.dy());
        assertEquals(1, Direction.RIGHT.dx());
        assertEquals(0, Direction.RIGHT.dy());
    }
}
