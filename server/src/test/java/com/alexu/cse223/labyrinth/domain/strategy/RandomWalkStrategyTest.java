package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.List;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class RandomWalkStrategyTest {

    /** A random source that always answers with a chosen index and counts the draws. */
    private static final class FixedRandom implements RandomSource {
        private final int answer;
        private int draws;
        private int lastBound;

        FixedRandom(int answer) {
            this.answer = answer;
        }

        @Override
        public int nextInt(int bound) {
            draws++;
            lastBound = bound;
            if (answer >= bound) {
                throw new IllegalStateException("answer " + answer + " is outside bound " + bound);
            }
            return answer;
        }

        @Override
        public double nextDouble() {
            throw new IllegalStateException("not expected");
        }
    }

    private static final Position HERO = new Position(0, 0);
    private static final Position CENTER = new Position(1, 1);

    /** Open 3x3 room: every cell inside it may be entered. */
    private static final Predicate<Position> OPEN_ROOM =
            p -> p.x() >= 0 && p.x() <= 2 && p.y() >= 0 && p.y() <= 2;

    private final RandomWalkStrategy strategy = new RandomWalkStrategy();

    @Test
    void legalMovesFollowDirectionOrder() {
        MoveContext context = new MoveContext(CENTER, HERO, OPEN_ROOM, new FixedRandom(0));

        assertEquals(List.of(
                new Position(1, 0), new Position(1, 2),
                new Position(0, 1), new Position(2, 1)), context.legalMoves());
    }

    @Test
    void picksTheChosenLegalNeighbour() {
        FixedRandom random = new FixedRandom(2);

        Position next = strategy.nextPosition(new MoveContext(CENTER, HERO, OPEN_ROOM, random));

        assertEquals(new Position(0, 1), next);
    }

    @Test
    void drawsExactlyOnceWithTheNumberOfLegalMovesAsBound() {
        FixedRandom random = new FixedRandom(0);

        strategy.nextPosition(new MoveContext(CENTER, HERO, OPEN_ROOM, random));

        assertEquals(1, random.draws);
        assertEquals(4, random.lastBound);
    }

    @Test
    void neverStepsOntoACellThatMayNotBeEntered() {
        Predicate<Position> onlyRightIsOpen = p -> p.equals(new Position(2, 1));
        FixedRandom random = new FixedRandom(0);

        Position next = strategy.nextPosition(new MoveContext(CENTER, HERO, onlyRightIsOpen, random));

        assertEquals(new Position(2, 1), next);
        assertEquals(1, random.lastBound);
    }

    @Test
    void staysPutWhenBoxedInAndDrawsNothing() {
        FixedRandom random = new FixedRandom(0);

        Position next = strategy.nextPosition(new MoveContext(CENTER, HERO, p -> false, random));

        assertEquals(CENTER, next);
        assertEquals(0, random.draws);
    }

    @Test
    void nullContextIsRejected() {
        assertThrows(NullPointerException.class, () -> strategy.nextPosition(null));
    }

    @Test
    void contextRejectsNullComponents() {
        RandomSource random = new FixedRandom(0);

        assertThrows(NullPointerException.class, () -> new MoveContext(null, HERO, OPEN_ROOM, random));
        assertThrows(NullPointerException.class, () -> new MoveContext(CENTER, null, OPEN_ROOM, random));
        assertThrows(NullPointerException.class, () -> new MoveContext(CENTER, HERO, null, random));
        assertThrows(NullPointerException.class, () -> new MoveContext(CENTER, HERO, OPEN_ROOM, null));
    }
}