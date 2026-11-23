package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class GreedyChaseStrategyTest {

    /** Fails the test if a strategy draws randomness when it should not. */
    private static final class ForbiddenRandom implements RandomSource {
        @Override
        public int nextInt(int bound) {
            throw new IllegalStateException("no draw expected");
        }

        @Override
        public double nextDouble() {
            throw new IllegalStateException("no draw expected");
        }
    }

    /** Open 5x5 room. */
    private static final Predicate<Position> ROOM = p -> p.x() >= 0 && p.x() <= 4 && p.y() >= 0 && p.y() <= 4;

    private static final Position MARKER = new Position(99, 99);
    private static final EnemyMovementStrategy FALLBACK = context -> MARKER;

    private final RandomSource random = new ForbiddenRandom();

    private GreedyChaseStrategy strategy(int radius) {
        return new GreedyChaseStrategy(radius, FALLBACK);
    }

    private MoveContext context(Position enemy, Position hero, Predicate<Position> canEnter) {
        return new MoveContext(enemy, hero, canEnter, random);
    }

    @Test
    void stepsTowardsAHeroWithinTheRadius() {
        Position next = strategy(3).nextPosition(context(new Position(2, 2), new Position(2, 0), ROOM));

        assertEquals(new Position(2, 1), next);
    }

    @Test
    void heroExactlyAtTheRadiusIsSensed() {
        Position next = strategy(2).nextPosition(context(new Position(2, 2), new Position(2, 0), ROOM));

        assertEquals(new Position(2, 1), next);
    }

    @Test
    void heroJustBeyondTheRadiusIsNotSensed() {
        Position next = strategy(1).nextPosition(context(new Position(2, 2), new Position(2, 0), ROOM));

        assertEquals(MARKER, next);
    }

    @Test
    void tiesGoToTheFirstDirectionInOrder() {
        // Hero is up-left: UP (2,1) and LEFT (1,2) are equally close, UP comes first.
        Position next = strategy(4).nextPosition(context(new Position(2, 2), new Position(0, 0), ROOM));

        assertEquals(new Position(2, 1), next);
    }

    @Test
    void canStepOntoTheHeroCell() {
        Position next = strategy(3).nextPosition(context(new Position(2, 2), new Position(2, 1), ROOM));

        assertEquals(new Position(2, 1), next);
    }

    @Test
    void usesTheFallbackWhenNoStepGetsCloser() {
        Predicate<Position> wallAbove = p -> ROOM.test(p) && !p.equals(new Position(2, 1));

        Position next = strategy(3).nextPosition(context(new Position(2, 2), new Position(2, 0), wallAbove));

        assertEquals(MARKER, next);
    }

    @Test
    void usesTheFallbackWhenBoxedIn() {
        Position next = strategy(3).nextPosition(context(new Position(2, 2), new Position(2, 0), p -> false));

        assertEquals(MARKER, next);
    }

    @Test
    void constructorRejectsBadArguments() {
        assertThrows(IllegalArgumentException.class, () -> new GreedyChaseStrategy(0, FALLBACK));
        assertThrows(NullPointerException.class, () -> new GreedyChaseStrategy(3, null));
    }

    @Test
    void nullContextIsRejected() {
        assertThrows(NullPointerException.class, () -> strategy(3).nextPosition(null));
    }
}