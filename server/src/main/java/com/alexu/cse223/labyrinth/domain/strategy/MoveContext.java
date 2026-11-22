package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.random.RandomSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.function.Predicate;

/**
 * Everything a strategy may look at when moving one enemy. One parameter
 * object, so adding a field later does not change every strategy.
 *
 * <p>The context holds a predicate and not the maze. The engine builds the
 * predicate as "the maze allows enemies here and no other enemy stands here",
 * so the rule about where enemies may go is written once, outside the
 * strategies.
 *
 * @param enemy    where the enemy stands now
 * @param hero     where the hero stands now
 * @param canEnter tells whether this enemy may step onto a cell, false for
 *                 every cell outside the grid
 * @param random   the only source of randomness a strategy may use
 */
public record MoveContext(Position enemy, Position hero, Predicate<Position> canEnter, RandomSource random) {

    /**
     * Checks that no component is null.
     *
     * @throws NullPointerException if any component is null
     */
    public MoveContext {
        Objects.requireNonNull(enemy, "enemy");
        Objects.requireNonNull(hero, "hero");
        Objects.requireNonNull(canEnter, "canEnter");
        Objects.requireNonNull(random, "random");
    }

    /**
     * Lists the neighbouring cells the enemy may step onto, in the fixed
     * {@link Direction} declaration order, so the same situation always gives
     * the same list.
     *
     * @return up to four positions, empty if the enemy is boxed in; never null
     */
    public List<Position> legalMoves() {
        List<Position> moves = new ArrayList<>(Direction.values().length);
        for (Direction direction : Direction.values()) {
            Position next = enemy.move(direction);
            if (canEnter.test(next)) {
                moves.add(next);
            }
        }
        return moves;
    }
}