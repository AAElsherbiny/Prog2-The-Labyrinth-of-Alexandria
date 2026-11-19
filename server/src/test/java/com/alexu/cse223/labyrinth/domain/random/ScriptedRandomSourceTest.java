package com.alexu.cse223.labyrinth.domain.random;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ScriptedRandomSourceTest {

    @Test
    void returnsValuesInOrder() {
        ScriptedRandomSource r = new ScriptedRandomSource(0.05, 2, 0.9);
        assertEquals(0.05, r.nextDouble());
        assertEquals(2, r.nextInt(5));
        assertEquals(0.9, r.nextDouble());
        assertEquals(0, r.remaining());
    }

    @Test
    void failsWhenScriptIsExhausted() {
        ScriptedRandomSource r = new ScriptedRandomSource(0.1);
        r.nextDouble();
        assertThrows(IllegalStateException.class, r::nextDouble);
    }

    @Test
    void rejectsIntOutsideBound() {
        ScriptedRandomSource r = new ScriptedRandomSource(7);
        assertThrows(IllegalStateException.class, () -> r.nextInt(5));
    }
}
