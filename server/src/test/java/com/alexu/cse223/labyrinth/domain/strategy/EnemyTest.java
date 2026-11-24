package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.domain.model.Position;
import org.junit.jupiter.api.Test;

class EnemyTest {

    private final EnemyMovementStrategy stayPut = context -> context.enemy();
    private final Position start = new Position(2, 3);

    @Test
    void startsAtTheGivenPositionWithTheGivenStrategy() {
        Enemy enemy = new Enemy(start, stayPut);

        assertEquals(start, enemy.position());
        assertSame(stayPut, enemy.strategy());
    }

    @Test
    void moveToChangesThePosition() {
        Enemy enemy = new Enemy(start, stayPut);

        enemy.moveTo(new Position(4, 3));

        assertEquals(new Position(4, 3), enemy.position());
    }

    @Test
    void moveToDoesNotChangeTheStrategy() {
        Enemy enemy = new Enemy(start, stayPut);

        enemy.moveTo(new Position(4, 3));

        assertSame(stayPut, enemy.strategy());
    }

    @Test
    void nullArgumentsAreRejected() {
        Enemy enemy = new Enemy(start, stayPut);

        assertThrows(NullPointerException.class, () -> new Enemy(null, stayPut));
        assertThrows(NullPointerException.class, () -> new Enemy(start, null));
        assertThrows(NullPointerException.class, () -> enemy.moveTo(null));
        assertEquals(start, enemy.position());
    }
}