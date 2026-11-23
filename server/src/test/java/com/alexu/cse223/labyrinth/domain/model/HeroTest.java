package com.alexu.cse223.labyrinth.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

public class HeroTest {

    private final Position start = new Position(1, 0);

    @Test
    void startsAtGivenPositionWithThreeLives() {
        Hero hero = new Hero(start);
        assertEquals(start, hero.position());
        assertEquals(3, hero.lives());
        assertTrue(hero.isAlive());
    }

    @Test
    void rejectsNullStartPosition() {
        assertThrows(NullPointerException.class, () -> new Hero(null));
    }

    @Test
    void moveToChangesPosition() {
        Hero hero = new Hero(start);
        hero.moveTo(new Position(4, 2));
        assertEquals(new Position(4, 2), hero.position());
    }

    @Test
    void loseLifeRemovesExactlyOne() {
        Hero hero = new Hero(start);
        hero.loseLife();
        assertEquals(2, hero.lives());
    }

    @Test
    void livesNeverGoBelowZeroAndHeroIsDead() {
        Hero hero = new Hero(start);
        for (int i = 0; i < 10; i++) {
            hero.loseLife();
        }
        assertEquals(0, hero.lives());
        assertFalse(hero.isAlive());
    }

    @Test
    void gainLifeAddsOneAndReportsTrue() {
        Hero hero = new Hero(start);
        assertTrue(hero.gainLife());
        assertEquals(4, hero.lives());
    }

    @Test
    void gainLifeIsCappedAtFive() {
        Hero hero = new Hero(start);
        hero.gainLife();
        hero.gainLife();
        assertEquals(Hero.MAX_LIVES, hero.lives());
        assertFalse(hero.gainLife());
        assertEquals(Hero.MAX_LIVES, hero.lives());
    }
}
