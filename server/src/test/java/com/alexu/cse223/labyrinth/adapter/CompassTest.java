package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import org.junit.jupiter.api.Test;

class CompassTest {

    private final Position hero = new Position(5, 5);

    @Test
    void pointsInAllEightDirections() {
        assertEquals("E",  Compass.bearing(hero, new Position(9, 5)));
        assertEquals("NE", Compass.bearing(hero, new Position(9, 1)));
        assertEquals("N",  Compass.bearing(hero, new Position(5, 1)));
        assertEquals("NW", Compass.bearing(hero, new Position(1, 1)));
        assertEquals("W",  Compass.bearing(hero, new Position(1, 5)));
        assertEquals("SW", Compass.bearing(hero, new Position(1, 9)));
        assertEquals("S",  Compass.bearing(hero, new Position(5, 9)));
        assertEquals("SE", Compass.bearing(hero, new Position(9, 9)));
    }

    @Test
    void degreesFollowTheMathsConvention() {
        assertEquals(0.0,   Compass.degrees(hero, new Position(9, 5)), 0.001);
        assertEquals(90.0,  Compass.degrees(hero, new Position(5, 1)), 0.001);
        assertEquals(180.0, Compass.degrees(hero, new Position(1, 5)), 0.001);
        assertEquals(270.0, Compass.degrees(hero, new Position(5, 9)), 0.001);
    }

    @Test
    void noDirectionWhenStandingOnTheExit() {
        assertNull(Compass.bearing(hero, hero));
    }

    @Test
    void picksTheNearestOfSeveralExits() {
        Position far = new Position(20, 20);
        Position near = new Position(6, 5);
        assertEquals(near, Compass.nearestExit(hero, List.of(far, near)));
    }
}




