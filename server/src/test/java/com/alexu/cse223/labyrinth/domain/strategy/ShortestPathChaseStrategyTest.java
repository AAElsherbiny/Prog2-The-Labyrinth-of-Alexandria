package com.alexu.cse223.labyrinth.domain.strategy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class ShortestPathChaseStrategyTest {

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

    private final ShortestPathChaseStrategy strategy = new ShortestPathChaseStrategy(new BfsPathFinder());

    /** Builds a walkability rule from text rows: '.' may be entered, anything else may not. */
    private static Predicate<Position> grid(String... rows) {
        return p -> p.y() >= 0 && p.y() < rows.length
                && p.x() >= 0 && p.x() < rows[p.y()].length()
                && rows[p.y()].charAt(p.x()) == '.';
    }

    private MoveContext context(Position enemy, Position hero, Predicate<Position> canEnter) {
        return new MoveContext(enemy, hero, canEnter, new ForbiddenRandom());
    }

    @Test
    void takesTheFirstStepOfTheShortestPathAroundAWall() {
        Predicate<Position> walkable = grid(
                ".....",
                ".###.",
                ".....");

        // The hero is straight below, but the wall forces the short way round on the left.
        Position next = strategy.nextPosition(context(new Position(1, 0), new Position(1, 2), walkable));

        assertEquals(new Position(0, 0), next);
    }

    @Test
    void stepsOntoTheHeroWhenAdjacent() {
        Position next = strategy.nextPosition(
                context(new Position(0, 0), new Position(1, 0), grid("...")));

        assertEquals(new Position(1, 0), next);
    }

    @Test
    void staysPutWhenNoPathExists() {
        Position next = strategy.nextPosition(
                context(new Position(0, 0), new Position(2, 0), grid(".#.", ".#.", ".#.")));

        assertEquals(new Position(0, 0), next);
    }

    @Test
    void staysPutWhenTheFirstStepMayNotBeEntered() {
        // The hero stands on a cell the enemy may not enter (like the entrance).
        Position next = strategy.nextPosition(
                context(new Position(0, 0), new Position(1, 0), grid(".#")));

        assertEquals(new Position(0, 0), next);
    }

    @Test
    void staysPutWhenAlreadyOnTheHero() {
        Position next = strategy.nextPosition(
                context(new Position(1, 1), new Position(1, 1), grid("...", "...", "...")));

        assertEquals(new Position(1, 1), next);
    }

    @Test
    void usesTheInjectedPathFinder() {
        PathFinder scripted = (from, to, walkable) -> Optional.of(
                List.of(from, new Position(1, 0), new Position(2, 0)));

        Position next = new ShortestPathChaseStrategy(scripted).nextPosition(
                context(new Position(0, 0), new Position(2, 0), grid("...")));

        assertEquals(new Position(1, 0), next);
    }

    @Test
    void constructorRejectsNullPathFinder() {
        assertThrows(NullPointerException.class, () -> new ShortestPathChaseStrategy(null));
    }

    @Test
    void nullContextIsRejected() {
        assertThrows(NullPointerException.class, () -> strategy.nextPosition(null));
    }
}