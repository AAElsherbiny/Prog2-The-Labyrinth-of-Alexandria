package com.alexu.cse223.labyrinth.domain.random;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SeededRandomSourceTest {

    @Test
    void sameSeedGivesSameSequence() {
        RandomSource a = new SeededRandomSource(42L);
        RandomSource b = new SeededRandomSource(42L);
        for (int i = 0; i < 100; i++) {
            assertEquals(a.nextInt(1000), b.nextInt(1000));
            assertEquals(a.nextDouble(), b.nextDouble());
        }
    }

    @Test
    void nextIntStaysWithinBound() {
        RandomSource r = new SeededRandomSource(7L);
        for (int i = 0; i < 1000; i++) {
            int v = r.nextInt(5);
            assertTrue(v >= 0 && v < 5);
        }
    }

    @Test
    void nextDoubleStaysWithinZeroAndOne() {
        RandomSource r = new SeededRandomSource(7L);
        for (int i = 0; i < 1000; i++) {
            double v = r.nextDouble();
            assertTrue(v >= 0.0 && v < 1.0);
        }
    }

    @Test
    void nonPositiveBoundIsRejected() {
        RandomSource r = new SeededRandomSource(1L);
        assertThrows(IllegalArgumentException.class, () -> r.nextInt(0));
    }
}
